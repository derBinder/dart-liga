import { getSeason } from "@/lib/liga/data";

// Here rather than in a page so the table and the players page share it.
export async function generateStaticParams() {
  const { season } = await getSeason();
  return season.teams.map((t) => ({ slug: t.slug }));
}

export default function Layout({ children }: LayoutProps<"/tabellen/[slug]">) {
  return children;
}
