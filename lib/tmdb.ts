/**
 * Movie data from TMDB. Every TMDB request goes through this file, to the tmdb
 * edge function (`supabase/functions/tmdb`), which holds the TMDB token so the
 * app doesn't. It answers signed-out people too, so they can browse movies,
 * but only signed-in users can cache one (cacheMovie).
 */

import { FunctionsHttpError, FunctionsRelayError } from "@supabase/supabase-js";

import { supabase } from "@/lib/supabase";

const IMAGE_URL = "https://image.tmdb.org/t/p";

export type Movie = {
  id: number;
  title: string;
  /** For `posterUrl`. Null when TMDB has no poster. */
  posterPath: string | null;
  /** TMDB's primary release date, as YYYY-MM-DD. Null when unknown. */
  releaseDate: string | null;
};

export type MovieDetails = Movie & {
  /** For `backdropUrl`. Null when TMDB has no backdrop. */
  backdropPath: string | null;
  /** In minutes. Null when unknown. */
  runtime: number | null;
  /** Genre names, in TMDB's order. */
  genres: string[];
  /** Null when TMDB has no description. */
  description: string | null;
  /** The top-billed cast's names, in billing order. Empty when unknown. */
  cast: string[];
};

export type MoviePage = {
  movies: Movie[];
  /** Null on the last page. */
  nextPage: number | null;
};

/** The `code` the edge function sends with each of its errors. */
const PROXY_ERROR_CODES = [
  "not_configured",
  "tmdb",
  "bad_request",
  "unknown_route",
  "method_not_allowed",
  "cache_failed",
  "sign_in_required",
  "internal",
] as const;

type ProxyErrorCode = (typeof PROXY_ERROR_CODES)[number];

function isProxyErrorCode(value: unknown): value is ProxyErrorCode {
  return PROXY_ERROR_CODES.some((code) => code === value);
}

/** The edge function, or the platform in front of it, answered with an error. */
export class TmdbError extends Error {
  /** The HTTP status. */
  readonly status: number;
  /**
   * What the edge function says went wrong. Null when the error came from the
   * platform instead, e.g. the function isn't deployed or the session expired.
   */
  readonly code: ProxyErrorCode | null;

  constructor(status: number, code: ProxyErrorCode | null) {
    super(
      code === null
        ? `The tmdb function couldn't be reached (status ${status})`
        : `The tmdb function responded with status ${status} (${code})`,
    );
    this.name = "TmdbError";
    this.status = status;
    this.code = code;
  }

  /**
   * The backend isn't set up: the function isn't deployed, or it has no
   * working TMDB token. Only a developer can fix these.
   */
  get isSetupProblem() {
    return (
      this.code === "not_configured" ||
      (this.code === null && this.status === 404)
    );
  }

  /** The same request could succeed later: rate limited, or a server is down. */
  get isTemporary() {
    return (
      !this.isSetupProblem && (this.status === 429 || this.status >= 500)
    );
  }
}

/** The error's `code`, when the edge function sent one. */
async function readProxyErrorCode(
  response: Response,
): Promise<ProxyErrorCode | null> {
  try {
    const body: unknown = await response.json();
    const code =
      typeof body === "object" && body !== null && "code" in body
        ? body.code
        : null;
    return isProxyErrorCode(code) ? code : null;
  } catch {
    return null;
  }
}

/**
 * A GET to the edge function. `path` goes after /tmdb/, query string included.
 * Queries pass their `signal`; mutations, which can't be cancelled, don't.
 */
async function request<T>(path: string, signal?: AbortSignal): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(`tmdb/${path}`, {
    method: "GET",
    signal,
  });

  if (error instanceof FunctionsHttpError) {
    const response: Response = error.context;
    throw new TmdbError(response.status, await readProxyErrorCode(response));
  }
  if (error instanceof FunctionsRelayError) {
    const response: Response = error.context;
    throw new TmdbError(response.status, null);
  }
  if (error) {
    // A network failure, or the request was cancelled: not a TmdbError, so
    // it's retried and shown as a connection problem.
    throw error;
  }
  return data as T;
}

// The edge function's responses.
/** Search results, trending movies and recommendations. */
type SearchResponse = {
  page: number;
  /** Capped at the last page TMDB serves. */
  totalPages: number;
  results: Movie[];
};

type DetailsResponse = Movie & {
  backdropPath: string | null;
  runtime: number | null;
  genres: string[];
  overview: string | null;
  /** Missing from an edge function deployed before the cast was added. */
  cast?: string[];
};

/** One page of movies matching a title, best matches first. */
export async function searchMovies(
  query: string,
  page: number,
  signal: AbortSignal,
): Promise<MoviePage> {
  const response = await request<SearchResponse>(
    `search?query=${encodeURIComponent(query)}&page=${page}`,
    signal,
  );

  return {
    movies: response.results,
    nextPage: response.page < response.totalPages ? response.page + 1 : null,
  };
}

/** A movie with the details that search results don't include. */
export async function getMovieDetails(
  id: number,
  signal: AbortSignal,
): Promise<MovieDetails> {
  const { overview, cast, ...movie } = await request<DetailsResponse>(
    `movie/${id}`,
    signal,
  );

  return { ...movie, description: overview, cast: cast ?? [] };
}

/**
 * Saves a movie to the shared `films` cache, which only the edge function can
 * write. Rows that point at a film, such as a watchlist entry, need it first.
 * Signed-in users only: signed out, it fails with "sign_in_required".
 */
export async function cacheMovie(id: number): Promise<void> {
  await request<DetailsResponse>(`movie/${id}?cache=true`);
}

/** This week's most popular movies on TMDB, most popular first. */
export async function getTrendingMovies(signal: AbortSignal): Promise<Movie[]> {
  const response = await request<SearchResponse>("trending", signal);
  return response.results;
}

/** Movies TMDB recommends to people who liked one, best first. Up to 20. */
export async function getRecommendedMovies(
  id: number,
  signal: AbortSignal,
): Promise<Movie[]> {
  const response = await request<SearchResponse>(
    `movie/${id}/recommendations`,
    signal,
  );
  return response.results;
}

/**
 * A poster image's URL: 342px wide, sharp at each of the theme's `posterWidth`s,
 * or 500px for posters that fill a column of a grid.
 */
export function posterUrl(posterPath: string, large = false): string {
  return `${IMAGE_URL}/${large ? "w500" : "w342"}${posterPath}`;
}

/** A backdrop image's URL, 1280px wide: sharp across a phone's screen. */
export function backdropUrl(backdropPath: string): string {
  return `${IMAGE_URL}/w1280${backdropPath}`;
}
