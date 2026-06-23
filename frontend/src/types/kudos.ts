export interface KudosGif {
  url: string;
  previewUrl: string;
  width: number;
  height: number;
}

export interface KudosUser {
  userId: string;
  name: string;
  email: string;
}

export interface Kudos {
  id: string;
  sender: KudosUser;
  recipient: KudosUser;
  message: string;
  gif?: KudosGif;
  emoji?: string;
  tags: string[];
  likes: string[];
  createdAt: string;
}
