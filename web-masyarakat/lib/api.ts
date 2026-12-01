import { fetchSchedules, SchedulesResponse, JadwalItem } from './schedules';
import { fetchLocations, LocationsResponse, LokasiItem, JenisLokasi } from './locations';
import { fetchAnnouncements, AnnouncementsResponse, PengumumanItem } from './announcements';
import { fetchServices } from './services';
import { fetchSiteBundle, DynamicSiteBundle } from './site-settings';
import { fetchFaqs, FetchFaqsOptions } from './faqs';
import type { Layanan } from '../content/layanan';
import type { FAQItem } from '../content/faq';

export type {
  SchedulesResponse,
  JadwalItem,
  LocationsResponse,
  LokasiItem,
  JenisLokasi,
  AnnouncementsResponse,
  PengumumanItem,
  Layanan,
  DynamicSiteBundle,
  FAQItem,
  FetchFaqsOptions,
};

export async function getSchedules(kecamatan?: string): Promise<SchedulesResponse> {
  return fetchSchedules(kecamatan);
}

export async function getLocations(jenis?: string): Promise<LocationsResponse> {
  return fetchLocations(jenis);
}

export async function getAnnouncements(): Promise<AnnouncementsResponse> {
  return fetchAnnouncements();
}

export async function getServices(): Promise<Layanan[]> {
  return fetchServices();
}

export async function getSiteBundle(): Promise<DynamicSiteBundle> {
  return fetchSiteBundle();
}

export async function getFaqs(options?: FetchFaqsOptions): Promise<FAQItem[]> {
  return fetchFaqs(options);
}
