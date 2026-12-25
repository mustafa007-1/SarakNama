import type { Lang } from './i18n';

const URDU: Record<string, string> = {
  Attock: 'اٹک', Bahawalnagar: 'بہاولنگر', Bahawalpur: 'بہاولپور', Bhakkar: 'بھکر', Chakwal: 'چکوال', Chiniot: 'چنیوٹ', 'Dera Ghazi Khan': 'ڈیرہ غازی خان', Faisalabad: 'فیصل آباد',
  Gujranwala: 'گوجرانوالہ', Gujrat: 'گجرات', Hafizabad: 'حافظ آباد', Jhang: 'جھنگ', Jhelum: 'جہلم', Kasur: 'قصور', Khanewal: 'خانیوال', Khushab: 'خوشاب', Lahore: 'لاہور', Layyah: 'لیہ',
  Lodhran: 'لودھراں', 'Mandi Bahauddin': 'منڈی بہاؤالدین', Mianwali: 'میانوالی', Multan: 'ملتان', Murree: 'مری', Muzaffargarh: 'مظفر گڑھ', 'Nankana Sahib': 'ننکانہ صاحب', Narowal: 'نارووال',
  Okara: 'اوکاڑہ', Pakpattan: 'پاکپتن', 'Rahim Yar Khan': 'رحیم یار خان', Rajanpur: 'راجن پور', Rawalpindi: 'راولپنڈی', Sahiwal: 'ساہیوال', Sargodha: 'سرگودھا', Sheikhupura: 'شیخوپورہ',
  Sialkot: 'سیالکوٹ', 'Toba Tek Singh': 'ٹوبہ ٹیک سنگھ', Vehari: 'وہاڑی',
  Punjab: 'پنجاب', Sindh: 'سندھ', Balochistan: 'بلوچستان', 'Khyber Pakhtunkhwa': 'خیبر پختونخوا', Islamabad: 'اسلام آباد', 'Gilgit-Baltistan': 'گلگت بلتستان', 'Azad Jammu and Kashmir': 'آزاد جموں و کشمیر',
};
export const placeName = (id: string, lang: Lang) => (lang === 'ur' ? (URDU[id] ?? id) : id);
