/**
 * The TMDB API. Every TMDB request goes through this file, so it's the only one
 * to change when requests move behind a server.
 *
 * The token is built into the app, where it can be read out of a released copy.
 * Move it behind a server before release.
 */

// Expo only fills this in when it's written out exactly like this.
const accessToken = process.env.EXPO_PUBLIC_TMDB_READ_ACCESS_TOKEN;

const API_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p";
const LANGUAGE = "en-US";

/** TMDB rejects pages past this one. */
const MAX_PAGE = 500;

export type Movie = {
  id: number;
  title: string;
  /** For `posterUrl`. Null when TMDB has no poster. */
  posterPath: string | null;
  /** TMDB's primary release date, as YYYY-MM-DD. Null when unknown. */
  releaseDate: string | null;
};

export type MoviePage = {
  movies: Movie[];
  /** Null on the last page. */
  nextPage: number | null;
};

/** TMDB answered with an error, or there's no token to ask it with. */
export class TmdbError extends Error {
  /** The HTTP status. Null when the token is missing, so nothing was sent. */
  readonly status: number | null;

  constructor(status: number | null) {
    super(
      status === null
        ? "EXPO_PUBLIC_TMDB_READ_ACCESS_TOKEN is not set"
        : `TMDB responded with status ${status}`,
    );
    this.name = "TmdbError";
    this.status = status;
  }

  /** The token is missing, or TMDB rejected it. */
  get isTokenProblem() {
    return this.status === null || this.status === 401;
  }

  /** The same request could succeed later: rate limited, or TMDB is down. */
  get isTemporary() {
    return this.status !== null && (this.status === 429 || this.status >= 500);
  }
}

async function request<T>(
  path: string,
  params: Record<string, string | number | boolean>,
  signal: AbortSignal,
): Promise<T> {
  if (!accessToken) {
    throw new TmdbError(null);
  }

  const query = Object.entries(params)
    .map(([name, value]) => `${name}=${encodeURIComponent(value)}`)
    .join("&");
  const response = await fetch(`${API_URL}${path}?${query}`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    signal,
  });

  if (!response.ok) {
    throw new TmdbError(response.status);
  }
  return (await response.json()) as T;
}

// Only the fields the app uses.
type SearchResponse = {
  page: number;
  total_pages: number;
  results: {
    id: number;
    title: string;
    poster_path: string | null;
    release_date?: string; // empty when unknown
  }[];
};

/** One page of movies matching a title, best matches first. */
export async function searchMovies(
  query: string,
  page: number,
  signal: AbortSignal,
): Promise<MoviePage> {
  const response = await request<SearchResponse>(
    "/search/movie",
    { query, page, include_adult: false, language: LANGUAGE },
    signal,
  );
  const lastPage = Math.min(response.total_pages, MAX_PAGE);

  return {
    movies: response.results.map((movie) => ({
      id: movie.id,
      title: movie.title,
      posterPath: movie.poster_path,
      releaseDate: movie.release_date || null,
    })),
    nextPage: response.page < lastPage ? response.page + 1 : null,
  };
}

type DetailsResponse = {
  runtime: number | null; // 0 when unknown
};

/**
 * A movie's runtime in minutes, or null when unknown. Search results don't
 * include it, so it takes a request per movie.
 */
export async function getMovieRuntime(
  id: number,
  signal: AbortSignal,
): Promise<number | null> {
  const { runtime } = await request<DetailsResponse>(
    `/movie/${id}`,
    { language: LANGUAGE },
    signal,
  );
  return runtime || null;
}

/** A poster image's URL, 342px wide: sharp at the theme's `posterWidth`. */
export function posterUrl(posterPath: string): string {
  return `${IMAGE_URL}/w342${posterPath}`;
}
