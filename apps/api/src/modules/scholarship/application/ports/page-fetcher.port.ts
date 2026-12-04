export interface FetchedPage {
  url: string
  /** Readable text of the page with markup and boilerplate removed */
  text: string
}

export interface PageFetcher {
  fetch(url: string): Promise<FetchedPage>
}

export const PAGE_FETCHER = Symbol('PAGE_FETCHER')
