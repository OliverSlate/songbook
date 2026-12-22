export type Selection = { type: "album" | "song"; id: string } | null;

export type Album = {
  id: string;
  name: string;
  releaseDate: string;
};

export type Section = {
  order: number | undefined;
  name: string;
  content: string;
};

export type Song = {
  id: string;
  name: string;
  key: string;
  tempo: string;
  isFinished: boolean | null;
  albumId: string | null;
  // Older saved songs will not have this value. In that case their saved array
  // position is used until the album is reordered.
  trackOrder?: number;
  sections: Section[];
};

export type AlbumTreeItem = {
  album: Album;
  songs: Song[];
};
