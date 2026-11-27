import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Home as HomeIcon, Info } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { PRICE_DISCLAIMER } from '../../config/businessConfig';
import { formatINR } from '../../utils/bookingLogic';
import { SafeImage } from '../../components/SafeImage';

export const ServiceDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { services } = useApp();

  const service = services.find((s) => s.id === id);

  if (!service) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <h1 className="font-display font-bold text-2xl text-[#102C54] mb-3">
          Diagnostic Test Not Found
        </h1>
        <p className="text-sm text-[#718096] mb-6">
          The requested test could not be located in our current directory.
        </p>
        <Link
          to="/services"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1677D2] text-white text-sm font-semibold rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Services &amp; Tests
        </Link>
      </div>
    );
  }

  const related = services
    .filter((s) => s.category === service.category && s.id !== service.id && s.active)
    .slice(0, 3);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <Link
        to="/services"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[#4A5568] hover:text-[#102C54] mb-8"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to All Services &amp; Tests
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-16">
        <div className="lg:col-span-6 rounded-xl overflow-hidden border border-[#DCE6F2] bg-[#EBF2FA] aspect-[4/3]">
          <SafeImage
            src={service.imageUrl}
            alt={service.name}
            loading="eager"
            className="w-full h-full object-cover"
          />
        </div>

        <div className="lg:col-span-6 bg-white border border-[#DCE6F2] rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#718096] mb-2">
              <span className="font-semibold text-[#1677D2]">{service.category}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {service.estimatedDuration || 'Confirmed upon scheduling'}
              </span>
              {service.homeCollectionEligible && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                    <HomeIcon className="w-3.5 h-3.5" />
                    Home Collection Eligible
                  </span>
                </>
              )}
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#102C54] tracking-tight mb-3">
              {service.name}
            </h1>
            <p className="text-sm sm:text-base text-[#4A5568] leading-relaxed">
              {service.description}
            </p>
          </div>

          <div className="p-4 bg-[#F4F8FC] border border-[#DCE6F2] rounded-lg flex items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[#718096]">Indicative Demo Price</p>
              <p className="font-mono font-bold text-2xl text-[#102C54] tabular-nums">
                {formatINR(service.price)}
              </p>
            </div>
            <Link
              to={`/book?service=${encodeURIComponent(service.id)}`}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#1677D2] hover:bg-[#115FA8] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap"
            >
              <Calendar className="w-4 h-4" />
              Book Appointment
            </Link>
          </div>

          {service.preparationInfo && (
            <div className="pt-4 border-t border-[#EBF2FA]">
              <h2 className="font-display font-semibold text-sm text-[#102C54] mb-2 flex items-center gap-1.5">
                <Info className="w-4 h-4 text-[#1677D2]" />
                Preparation Guidance (General Information)
              </h2>
              <p className="text-sm text-[#4A5568] leading-relaxed">
                {service.preparationInfo}
              </p>
            </div>
          )}

          <p className="text-xs text-[#718096] pt-4 border-t border-[#EBF2FA]">
            {PRICE_DISCLAIMER}
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <div>
          <h2 className="font-display font-bold text-xl text-[#102C54] mb-6">
            More in {service.category}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.map((item) => (
              <div
                key={item.id}
                className="bg-white border border-[#DCE6F2] rounded-xl p-5 flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-display font-bold text-base text-[#102C54] mb-1.5">
                    {item.name}
                  </h3>
                  <p className="text-xs text-[#718096] line-clamp-2 mb-4">{item.description}</p>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-[#EBF2FA]">
                  <span className="font-mono font-bold text-sm text-[#102C54] tabular-nums">
                    {formatINR(item.price)}
                  </span>
                  <Link
                    to={`/services/${item.id}`}
                    className="text-xs font-semibold text-[#1677D2] hover:text-[#102C54]"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
