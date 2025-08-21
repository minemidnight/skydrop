export type ContentDoc = {
  slug: string;
  title: string;
  body: string;
};

export async function loadDocs(): Promise<ContentDoc[]> {
  // Placeholder for Vite MDX content collection wiring
  return [];
}
