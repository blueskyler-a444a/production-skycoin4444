// @ts-nocheck
import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ShoppingCart, Search, Filter } from 'lucide-react';

export default function EscrowShop() {
  const [category, setCategory] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: listings, isLoading } = trpc.escrow.listListings.useQuery({ category, limit: 20 });
  const categories = ['Electronics', 'Art', 'Services', 'Digital', 'Collectibles', 'Gaming'];

  const filteredListings = listings?.filter(
    (item: any) =>
      item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="min-h-screen bg-gradient-to-b from-black via-purple-950/20 to-black p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-white mb-2 flex items-center gap-3">
            <ShoppingCart className="w-10 h-10 text-cyan-400" />
            Escrow Marketplace
          </h1>
          <p className="text-gray-400">Marketplace preview · transaction and escrow protections have not been independently verified</p>
        </div>

        {/* Search & Filter */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="md:col-span-2 relative">
            <Search className="absolute left-3 top-3 w-5 h-5 text-gray-500" />
            <Input
              placeholder="Search listings..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 bg-gray-900 border-gray-700 text-white"
            />
          </div>
          <div className="rounded-lg border border-gray-700 bg-gray-900 px-4 py-2 text-sm text-gray-400">
            Preview pricing only · no cash value
          </div>
        </div>

        {/* Categories */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
          <Button
            onClick={() => setCategory('')}
            variant={category === '' ? 'default' : 'outline'}
            className="whitespace-nowrap"
          >
            All
          </Button>
          {categories.map((cat) => (
            <Button
              key={cat}
              onClick={() => setCategory(cat)}
              variant={category === cat ? 'default' : 'outline'}
              className="whitespace-nowrap"
            >
              {cat}
            </Button>
          ))}
        </div>

        {/* Listings Grid */}
        {isLoading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-cyan-400 mx-auto"></div>
          </div>
        ) : filteredListings.length === 0 ? (
          <Card className="bg-gray-900 border-gray-700 p-12 text-center">
            <p className="text-gray-400">No listings found. Be the first to sell!</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredListings.map((listing: any) => (
              <Card
                key={listing.id}
                className="bg-gradient-to-br from-gray-900 to-gray-950 border-gray-700 overflow-hidden hover:border-cyan-500/50 transition-all"
              >
                {/* Image Placeholder */}
                <div className="w-full h-40 bg-gradient-to-br from-cyan-600/20 to-purple-600/20 flex items-center justify-center">
                  {listing.imageUrl ? (
                    <img src={listing.imageUrl} alt={listing.title} className="w-full h-full object-cover" />
                  ) : (
                    <ShoppingCart className="w-12 h-12 text-gray-600" />
                  )}
                </div>

                {/* Content */}
                <div className="p-4">
                  <h3 className="text-lg font-bold text-white mb-1">{listing.title}</h3>
                  <p className="text-sm text-gray-400 mb-3 line-clamp-2">{listing.description}</p>

                  {/* Preview-only pricing */}
                  <div className="rounded-lg bg-gray-800 p-3 mb-4 text-sm">
                    <div className="text-cyan-300 font-semibold">{listing.priceSky} SKY444 preview units</div>
                    <div className="text-gray-500 text-xs">In-app display unit only · no cash value</div>
                  </div>

                  {/* Category & Stock */}
                  <div className="flex justify-between items-center mb-4 text-xs">
                    <span className="bg-purple-900/50 text-purple-300 px-2 py-1 rounded">
                      {listing.category}
                    </span>
                    <span className="text-gray-400">Stock: {listing.quantity}</span>
                  </div>

                  {/* Buy Button */}
                  <Button
                    disabled
                    className="w-full bg-gradient-to-r from-cyan-600 to-purple-600 hover:from-cyan-700 hover:to-purple-700"
                  >
                    Preview only · purchases disabled
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Seller Info */}
        <Card className="bg-gray-900 border-gray-700 p-6 mt-8">
          <h3 className="text-xl font-bold text-white mb-3">Want to Sell?</h3>
          <p className="text-gray-400 mb-4">
            Listing and escrow workflows are previews. Do not submit real goods, payments, or personal financial information until the service has been tested and reviewed.
          </p>
          <Button disabled className="bg-gradient-to-r from-cyan-600 to-purple-600">Listings disabled in preview</Button>
        </Card>
      </div>
    </div>
  );
}
