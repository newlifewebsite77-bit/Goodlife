import React, { useMemo, useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, Clock, Home as HomeIcon } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { PRICE_DISCLAIMER, SERVICE_CATEGORIES } from '../../config/businessConfig';
import type { ServiceCategory } from '../../types';
import { filterAndSortServices, type ServiceSortBy } from '../../utils/catalogLogic';
import { formatINR } from '../../utils/bookingLogic';
import { SafeImage } from '../../components/SafeImage';

export const ServicesPage: React.FC = () => {
  const { services } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = (searchParams.get('category') as ServiceCategory | null) || 'All';

  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory | 'All'>(initialCat);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<ServiceSortBy>('default');

  useEffect(() => {
    const paramCat = searchParams.get('category') as ServiceCategory | null;
    if (paramCat && SERVICE_CATEGORIES.some((c) => c.name === paramCat)) {
      setSelectedCategory(paramCat);
    } else if (!paramCat) {
      setSelectedCategory('All');
    }
  }, [searchParams]);

  const handleCategoryChange = (cat: ServiceCategory | 'All') => {
    setSelectedCategory(cat);
    if (cat === 'All') {
      searchParams.delete('category');
      setSearchParams(searchParams, { replace: true });
    } else {
      setSearchParams({ category: cat }, { replace: true });
    }
  };

  const filteredServices = useMemo(
    () =>
      filterAndSortServices(services, {
        category: selectedCategory,
        search: searchQuery,
        sortBy,
        activeOnly: true,
      }),
    [services, selectedCategory, searchQuery, sortBy]
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      {/* Header */}
      <div className="max-w-3xl mb-8">
        <p className="text-xs font-semibold text-[#1677D2] tracking-wide mb-2">
          Diagnostic Services &amp; Test Catalogue
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#102C54] tracking-tight mb-3">
          Imaging Scans &amp; Pathology Panels
        </h1>
        <p className="text-sm sm:text-base text-[#4A5568] leading-relaxed">
          Browse our full list of MRI, CT, Ultrasound, Digital X-Ray, Pathology, and Cardiac Diagnostics services. Select any test to review preparation guidance or request an appointment.
        </p>
      </div>

      {/* Price Disclaimer */}
      <div className="bg-white border border-[#DCE6F2] rounded-lg px-4 py-3 text-xs text-[#4A5568] mb-8">
        {PRICE_DISCLAIMER}
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white border border-[#DCE6F2] rounded-xl p-4 sm:p-5 mb-8 space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#718096] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <label htmlFor="service-search" className="sr-only">
              Search diagnostic tests
            </label>
            <input
              id="service-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by test name, scan type, or keyword (e.g. MRI Brain, Thyroid, ECG)..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg text-[#1B293B] placeholder:text-[#718096] focus:bg-white focus:border-[#1677D2] focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <SlidersHorizontal className="w-4 h-4 text-[#718096] shrink-0" aria-hidden="true" />
            <label htmlFor="service-sort" className="sr-only">
              Sort tests
            </label>
            <select
              id="service-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as ServiceSortBy)}
              className="px-3.5 py-2.5 text-sm bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg text-[#1B293B] focus:bg-white focus:border-[#1677D2] focus:outline-none"
            >
              <option value="default">Sort: Featured Order</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="name-asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="tablist"
          aria-label="Diagnostic test categories"
          className="flex flex-wrap items-center gap-1.5 p-1 bg-[#F4F8FC] rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedCategory === 'All'}
            onClick={() => handleCategoryChange('All')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              selectedCategory === 'All'
                ? 'bg-white text-[#102C54] shadow-sm'
                : 'text-[#4A5568] hover:text-[#102C54]'
            }`}
          >
            All Categories ({services.filter((s) => s.active).length})
          </button>
          {SERVICE_CATEGORIES.map((cat) => (
            <button
              key={cat.name}
              type="button"
              role="tab"
              aria-selected={selectedCategory === cat.name}
              onClick={() => handleCategoryChange(cat.name)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                selectedCategory === cat.name
                  ? 'bg-white text-[#102C54] shadow-sm'
                  : 'text-[#4A5568] hover:text-[#102C54]'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Result Count */}
      <p className="text-xs text-[#718096] mb-5 tabular-nums">
        Showing {filteredServices.length} diagnostic {filteredServices.length === 1 ? 'test' : 'tests'}
        {selectedCategory !== 'All' ? ` in ${selectedCategory}` : ''}
      </p>

      {/* Services Grid */}
      {filteredServices.length === 0 ? (
        <div className="bg-white border border-[#DCE6F2] rounded-xl p-12 text-center">
          <p className="font-display font-semibold text-base text-[#102C54] mb-2">
            No matching diagnostic tests found
          </p>
          <p className="text-sm text-[#718096] mb-5">
            Try clearing your search filter or switching to All Categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              handleCategoryChange('All');
            }}
            className="px-4 py-2 text-sm font-semibold text-white bg-[#1677D2] rounded-lg hover:bg-[#115FA8]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredServices.map((service) => (
            <article
              key={service.id}
              className="bg-white border border-[#DCE6F2] rounded-xl overflow-hidden flex flex-col hover:border-[#1677D2]/50 transition-colors"
            >
              <div className="aspect-[16/9] bg-[#EBF2FA] overflow-hidden">
                <SafeImage
                  src={service.imageUrl}
                  alt={service.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2 text-xs text-[#718096] mb-2">
                  <span className="font-medium text-[#1677D2]">{service.category}</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {service.estimatedDuration}
                  </span>
                </div>
                <h2 className="font-display font-bold text-lg text-[#102C54] mb-2">
                  {service.name}
                </h2>
                <p className="text-sm text-[#718096] leading-relaxed mb-4 flex-1">
                  {service.description}
                </p>
                {service.homeCollectionEligible && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 mb-4">
                    <HomeIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    Home Sample Collection Available
                  </p>
                )}
                <div className="pt-4 border-t border-[#EBF2FA] flex items-center justify-between gap-3">
                  <div>
                    <span className="block text-[11px] text-[#718096]">Demo Price</span>
                    <span className="font-mono font-bold text-lg text-[#102C54] tabular-nums">
                      {formatINR(service.price)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/services/${service.id}`}
                      className="px-3 py-2 text-xs font-semibold text-[#102C54] bg-[#F4F8FC] hover:bg-[#E7EFF8] rounded-lg transition-colors whitespace-nowrap"
                    >
                      View Details
                    </Link>
                    <Link
                      to={`/book?service=${encodeURIComponent(service.id)}`}
                      className="px-3.5 py-2 text-xs font-semibold text-white bg-[#1677D2] hover:bg-[#115FA8] rounded-lg transition-colors whitespace-nowrap"
                    >
                      Book Now
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
