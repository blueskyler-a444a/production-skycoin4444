import { HonestPreviewPage } from "@/components/HonestPreviewPage";

export default function NFTGallery() {
  return (
    <HonestPreviewPage
      feature="NFT gallery"
      title="NFT listings are unpublished"
      description="This gallery does not invent floor prices, volume, holders, or a sample catalog."
      details="Minting and Buy Now actions stay unavailable. Marketplace checkout is also disabled in this preview."
      primaryHref="/marketplace"
      primaryLabel="Marketplace preview"
      secondaryHref="/wallet"
      secondaryLabel="Wallet preview"
    />
  );
}
