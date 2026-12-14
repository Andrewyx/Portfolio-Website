// Provided by plugins/posts.ts: metadata for every post in posts/*.md (drafts in dev only).
declare module "virtual:posts" {
  export const posts: {
    slug: string;
    title: string;
    date: string;
    summary: string;
    draft: boolean;
  }[];
}
