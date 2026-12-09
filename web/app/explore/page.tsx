import ExploreContent from "../../components/ExploreContent";

type Props = {
  searchParams: Promise<{ q?: string; category?: string }>;
};

export default async function ExplorePage({ searchParams }: Props) {
  const params = await searchParams;
  return (
    <ExploreContent
      initialQuery={params.q ?? ""}
      initialCategory={params.category ?? ""}
    />
  );
}
