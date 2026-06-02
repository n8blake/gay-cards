import CardMessageFlow from "./card-message-flow";

type CardPageProps = {
  params: Promise<{
    card: string;
  }>;
};

export default async function CardPage({ params }: CardPageProps) {
  const { card } = await params;

  return <CardMessageFlow card={card} />;
}
