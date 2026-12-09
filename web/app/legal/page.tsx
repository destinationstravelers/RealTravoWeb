import LegalContent from "../../components/LegalContent";

type Props = {
  searchParams: Promise<{ kind?: string }>;
};

export default async function LegalPage({ searchParams }: Props) {
  const params = await searchParams;
  const kind = params.kind === "privacy" ? "privacy" : "terms";
  return <LegalContent kind={kind} />;
}
