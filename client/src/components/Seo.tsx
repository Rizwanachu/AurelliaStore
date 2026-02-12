import { Helmet } from "react-helmet-async";

export default function Seo(props: { title: string; description?: string }) {
  const title = props.title ? `${props.title} · Aurelle` : "Aurelle";
  const description =
    props.description ??
    "Aurelle — luxury ethnicwear curated with a boutique sensibility. New arrivals, limited pieces, and timeless silhouettes.";

  return (
    <Helmet>
      <title>{title}</title>
      <meta name="description" content={description} />
    </Helmet>
  );
}
