// The TMDB proxy, on Supabase Edge Functions (Deno).
//
// It keeps the TMDB token on the server, out of the app, and is the only thing
// that writes the shared `films` cache (clients have no write grants on it).
// The app calls it signed in or out, so people can browse movies without an
// account: withSupabase accepts a user's JWT, or else the project's publishable
// key, and rejects anything else with a 401. (config.jsonc turns verify_jwt
// off, since the publishable key isn't a JWT.) Only signed-in users may cache.
//
// Routes, under /tmdb:
//   GET search?query=&page=      one page of search results
//   GET movie/:id[?cache=true]   a movie's details, with its top-billed cast;
//                                cache=true upserts its films row instead of
//                                fetching the cast, and needs a signed-in user
//   GET movie/:id/recommendations   movies TMDB recommends to people who liked
//                                it, best first
//   GET trending                 this week's popular movies
//
// lib/tmdb.ts in the app reads these responses; keep the two in step.

import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";

const TMDB_URL = "https://api.themoviedb.org/3";
const LANGUAGE = "en-US";

/** TMDB rejects pages past this one. */
const MAX_PAGE = 500;

/** How many of a movie's cast to send, in billing order. */
const MAX_CAST = 20;

/** TMDB's API Read Access Token, set with `supabase secrets set`. */
const tmdbToken = Deno.env.get("TMDB_API_KEY");

/**
 * What went wrong, sent as `code` with every error. The app reads it
 * (ProxyErrorCode in lib/tmdb.ts) to tell this function's errors from the
 * platform's, such as the function not being deployed.
 */
type ErrorCode =
  | "not_configured" // TMDB_API_KEY is missing, or TMDB rejects it
  | "tmdb" // TMDB answered with an error; the status is TMDB's
  | "bad_request"
  | "unknown_route"
  | "method_not_allowed"
  | "cache_failed"
  | "sign_in_required" // only signed-in users may do this
  | "internal";

/** An error to answer with: its status, code and message go back to the app. */
class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
  }
}

function errorResponse(status: number, code: ErrorCode, message: string) {
  return Response.json({ error: message, code }, { status });
}

// Only the fields used here.
type TmdbMovie = {
  id: number;
  title: string;
  poster_path: string | null;
  backdrop_path?: string | null;
  adult?: boolean;
  release_date?: string; // empty when unknown
  overview?: string | null; // empty when there isn't one
  runtime?: number | null; // 0 when unknown
  genres?: { id: number; name: string }[];
  vote_average?: number;
  vote_count?: number;
  // With append_to_response=credits. Cast is in billing order.
  credits?: { cast?: { name: string; order: number }[] };
};

type TmdbPage = {
  page: number;
  total_pages: number;
  results: TmdbMovie[];
};

/** A search result or trending movie. */
function toMovie(movie: TmdbMovie) {
  return {
    id: movie.id,
    title: movie.title,
    posterPath: movie.poster_path ?? null,
    releaseDate: movie.release_date || null,
  };
}

/** A movie with its details. cast is empty when credits weren't fetched. */
function toDetails(movie: TmdbMovie) {
  return {
    ...toMovie(movie),
    backdropPath: movie.backdrop_path ?? null,
    runtime: movie.runtime || null,
    genres: (movie.genres ?? []).map((genre) => genre.name),
    overview: movie.overview || null,
    cast: [...(movie.credits?.cast ?? [])]
      .sort((a, b) => a.order - b.order)
      .slice(0, MAX_CAST)
      .map((member) => member.name),
  };
}

/** One page of movies. totalPages is capped at the last page TMDB serves. */
function toPage(data: TmdbPage) {
  return {
    page: data.page,
    totalPages: Math.min(data.total_pages, MAX_PAGE),
    results: data.results.map(toMovie),
  };
}

async function tmdb<T>(path: string, params: Record<string, string> = {}) {
  if (!tmdbToken) {
    console.error("TMDB_API_KEY is not set. Set it with `supabase secrets set`.");
    throw new HttpError(500, "not_configured", "The server isn't set up for TMDB");
  }

  const url = new URL(`${TMDB_URL}${path}`);
  for (const [name, value] of Object.entries({ ...params, language: LANGUAGE })) {
    url.searchParams.set(name, value);
  }
  const response = await fetch(url, {
    headers: { Accept: "application/json", Authorization: `Bearer ${tmdbToken}` },
  });

  if (!response.ok) {
    // TMDB rejecting the token is the server's problem. Passed through, its 401
    // would look like the app's user wasn't signed in.
    if (response.status === 401) {
      console.error("TMDB rejected TMDB_API_KEY. It must be the API Read Access Token.");
      throw new HttpError(500, "not_configured", "The server isn't set up for TMDB");
    }
    // Everything else keeps its status, so the app can tell a missing movie
    // (404) from being rate limited (429) or TMDB being down (5xx).
    throw new HttpError(
      response.status,
      "tmdb",
      `TMDB responded with status ${response.status}`,
    );
  }
  return (await response.json()) as T;
}

async function search(url: URL) {
  const query = url.searchParams.get("query")?.trim() ?? "";
  const page = Number(url.searchParams.get("page") ?? "1");
  if (!Number.isInteger(page) || page < 1 || page > MAX_PAGE) {
    throw new HttpError(
      400,
      "bad_request",
      `page must be a whole number from 1 to ${MAX_PAGE}`,
    );
  }
  if (!query) {
    return { page: 1, totalPages: 0, results: [] };
  }

  const data = await tmdb<TmdbPage>("/search/movie", {
    query,
    page: String(page),
    include_adult: "false",
  });
  return toPage(data);
}

async function movie(
  id: string | undefined,
  url: URL,
  signedIn: boolean,
  cacheFilm: (movie: TmdbMovie) => Promise<void>,
) {
  if (!id || !/^\d+$/.test(id)) {
    throw new HttpError(400, "bad_request", "The movie id must be a number");
  }
  // Called with cache=true when a film is logged, rated or watchlisted, so
  // those rows have a films row to point at. Only signed-in users do those.
  const cache = url.searchParams.get("cache") === "true";
  if (cache && !signedIn) {
    throw new HttpError(401, "sign_in_required", "Sign in to save movies");
  }

  // Caching doesn't need the cast, so it skips the larger response.
  const data = await tmdb<TmdbMovie>(
    `/movie/${id}`,
    cache ? {} : { append_to_response: "credits" },
  );
  if (cache) {
    await cacheFilm(data);
  }
  return toDetails(data);
}

/** The first page of what TMDB recommends from a movie, without adult ones. */
async function recommendations(id: string) {
  if (!/^\d+$/.test(id)) {
    throw new HttpError(400, "bad_request", "The movie id must be a number");
  }
  const data = await tmdb<TmdbPage>(`/movie/${id}/recommendations`);
  return toPage({
    ...data,
    results: data.results.filter((movie) => !movie.adult),
  });
}

export default {
  // A user's JWT when signed in; the publishable key alone when signed out.
  fetch: withSupabase({ auth: ["user", "publishable"] }, async (req, ctx) => {
    try {
      if (req.method !== "GET") {
        throw new HttpError(405, "method_not_allowed", "Only GET is supported");
      }

      const url = new URL(req.url);
      // The path is /tmdb/<route...>.
      const [route, id, ...rest] = url.pathname.split("/").filter(Boolean).slice(1);

      // Writes with the secret key: clients can't write films themselves.
      const cacheFilm = async (data: TmdbMovie) => {
        const { error } = await ctx.supabaseAdmin.from("films").upsert({
          id: data.id,
          title: data.title,
          release_date: data.release_date || null,
          poster_path: data.poster_path ?? null,
          backdrop_path: data.backdrop_path ?? null,
          runtime: data.runtime || null,
          overview: data.overview || null,
          genres: data.genres ?? null,
          tmdb_vote_average: data.vote_average ?? null,
          tmdb_vote_count: data.vote_count ?? null,
          cached_at: new Date().toISOString(),
        });
        if (error) {
          console.error("Couldn't cache the film:", error);
          throw new HttpError(500, "cache_failed", "Couldn't save the movie");
        }
      };

      if (route === "search" && id === undefined) {
        return Response.json(await search(url));
      }
      if (route === "movie" && rest.length === 0) {
        const signedIn = ctx.authMode === "user";
        return Response.json(await movie(id, url, signedIn, cacheFilm));
      }
      if (
        route === "movie" &&
        id !== undefined &&
        rest.length === 1 &&
        rest[0] === "recommendations"
      ) {
        return Response.json(await recommendations(id));
      }
      if (route === "trending" && id === undefined) {
        return Response.json(toPage(await tmdb<TmdbPage>("/trending/movie/week")));
      }
      throw new HttpError(404, "unknown_route", "Not found");
    } catch (error) {
      if (error instanceof HttpError) {
        return errorResponse(error.status, error.code, error.message);
      }
      console.error(error);
      return errorResponse(500, "internal", "Something went wrong");
    }
  }),
};
