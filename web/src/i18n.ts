import { createContext, useContext } from 'react';

export type Lang = 'en' | 'ur';

const en = {
  tagline: 'Road crashes in Pakistan, explained with real records',
  navCheck: 'Crash check', navBrake: 'Braking', navMap: 'Map', navPatterns: 'Patterns', navData: 'Data',
  navGlobe: 'Globe', heroTitle: 'Where Pakistan’s roads turn deadly', heroLead: '{n} crashes that each killed 10 people or more, on one globe.', explore: 'Explore the globe', checkLink: 'Check a crash',
  tollTitle: 'At least {d} people died', tollText: 'That is the toll of these {n} crashes since {y}. Taller pins mark more deaths. The list comes from news reports and is not complete.',
  fireTitle: 'One fire killed {d}', fireText: 'On 25 June 2017 a fuel tanker overturned near Ahmedpur East, in Bahawalpur. A crowd had gathered to collect the fuel when it caught fire.',
  dayTitle: '{d} crashes a day in Punjab', dayText: 'Behind the headlines are the everyday ones. Rescue 1122 was sent to {n} between {from} and {to}. The taller the district, the more crashes for every 100,000 people.',
  seeDistricts: 'See every district', moreTitle: 'Now look closer', tileCheck: 'Change the vehicle, the hour or the weather, and watch the odds move.', tileBrake: 'At 70 km/h a motorbike needs {n} m to stop on a dry road.',
  tileTruck: 'of the people who died in Rawalpindi’s records were in a crash with a truck. Of everyone attended, only {p} were.', tileTruckLink: 'See the patterns', tileGap: 'About 1 crash in {x} reaches police records', tileGapText: 'Punjab in 2024, against the crashes Rescue 1122 attended.', tileGapLink: 'Open the flat map', tileOpen: 'Free and open source', tileOpenText: 'The code, the data and both models are yours to use.', tileOpenLink: 'Sources and downloads',
  navHome: 'Home', titleHome: 'SarakNama: road crashes in Pakistan', homeTitle: 'Road crashes in Pakistan', layerCrashes: 'Deadliest crashes', layerDistricts: 'Punjab districts',
  homeCrashes: '{n} crashes that killed 10 people or more, as reported in the news since {y}. At least {d} people died in them. The list is not complete, and a pin shows the area, not the exact spot.',
  homeDistricts: 'Crashes a month that Rescue 1122 attended for every 100,000 people. The taller the district, the more crashes.',
  search: 'Search places', noMatch: 'No place matches that. Try a city or a district.', killedN: '{n} killed', injuredN: '{n} injured', oneCrash: '{date}', manyCrashes: '{n} crashes, the last in {y}',
  k_fall: 'Fell from the road', k_collision: 'Collision', k_fire: 'Fire', k_overturn: 'Overturned', k_water: 'Fell into water', k_train: 'Hit by a train',
  report: 'Report', openMaps: 'Open in Maps', copied: 'Link copied', prev: 'Previous place', next: 'Next place', recenter: 'Show all of Pakistan', approx: 'The pin is approximate. Tolls are those reported at the time.',
  globeLabel: 'A 3D globe centred on Pakistan, with a pin for each place. Arrow keys move it, plus and minus zoom, Home shows the whole country. The list has the same places.',
  storyLabel: 'A 3D globe with a pin for every crash. It moves as you scroll. All places are listed on the globe page.',
  noGlobe: 'Your browser cannot draw the 3D globe. The list has every place.', resize: 'Resize the panel', hintTouch: 'Drag to spin, pinch to zoom, tap a pin', hintMouse: 'Drag to spin, scroll to zoom, click a pin',
  flatMap: 'Flat map and full ranking', flatMapNote: 'Punjab by district, police figures, deaths by year', details: 'More about the crash', done: 'Done', zoomIn: 'Zoom in', zoomOut: 'Zoom out', showDetails: 'Show details',
  call: 'Call 1122', callLabel: 'Call Rescue 1122', language: 'اردو', languageLabel: 'اردو میں دیکھیں', dark: 'Dark colours', light: 'Light colours', skip: 'Skip to content',
  loading: 'Loading', failed: 'This part could not load. Check your connection, then try again.', retry: 'Try again', table: 'Show as a table',

  checkTitle: 'How deadly is a crash like this?',
  checkLead: 'Choose what happened. Two models that learned from {n} people attended by Rescue 1122 in Rawalpindi answer at once, on your own device.',
  involved: 'Vehicles in the crash', twoBikes: 'Two motorbikes',
  hour: 'Time', dayType: 'Day', weekday: 'Weekday', weekend: 'Weekend', season: 'Season', winter: 'Winter', spring: 'Spring', summer: 'Summer', autumn: 'Autumn',
  weather: 'Weather', sunny: 'Clear', overcast: 'Cloudy', rainy: 'Rain', age: 'Age of the injured person', sex: 'Sex', male: 'Male', female: 'Female',
  cause: 'Cause noted by the rescue team', people: 'People attended', p1: '1', p2: '2', p3: '3 or more',
  a_u20: 'Under 20', a_20s: '20–30', a_30s: '31–40', a_40s: '41–50', a_50p: 'Over 50',
  c_speed: 'Speeding', c_careless: 'Carelessness', c_uturn: 'U-turn', c_wrongturn: 'Wrong turn', c_tyre: 'Burst tyre', c_wheelie: 'One-wheeling', c_other: 'Something else',
  v_motorbike: 'Motorbike', v_car: 'Car', v_rickshaw: 'Rickshaw', v_van: 'Van', v_bus: 'Bus', v_truck: 'Truck', v_tractor: 'Tractor', v_bicycle: 'Bicycle', v_cart: 'Cart', v_train: 'Train', v_other: 'Other',
  signBig: '{n} of 1,000 died', signBig0: 'Under 1 in 1,000 died',
  resultTitle: 'Of every 1,000 people attended after crashes like this',
  died: 'died', serious: 'badly hurt', minor: 'lightly hurt', Died: 'Died', Serious: 'Badly hurt', Minor: 'Lightly hurt', under1: 'under 1',
  seriousMeans: 'Badly hurt means a fracture, a head injury or a spinal injury. Deaths are those in the rescue record. People who died later in hospital are probably missing.',
  vsMore: 'That is {x} times the average of {avg} deaths in 1,000.', vsLess: 'The average is {avg} deaths in 1,000, so this kind of crash is less deadly than most.', vsSame: 'That is close to the average of {avg} deaths in 1,000.',
  modelsSay: 'The two models say {a} and {b} deaths.', modelsSame: 'Both models say {a}.',
  alikeDay: 'What really happened: {n} people in the records were in daytime crashes with exactly these vehicles. {d} died.',
  alikeNight: 'What really happened: {n} people in the records were in night crashes with exactly these vehicles. {d} died.',
  alikeNone: 'Fewer than 10 people in the records were in a crash with exactly these vehicles, so treat this estimate as a rough guess.',
  changeTitle: 'Change one thing', changeLead: 'Deaths in 1,000 if one detail were different. Tap to try it.',
  ch_without: 'Without the {v}', ch_with: 'With a {v}', ch_truckFor: 'A truck instead of the {v}', ch_busFor: 'A bus instead of the {v}', ch_byDay: 'At 1 pm', ch_byNight: 'At 1 am', ch_older: 'Injured person over 50', ch_younger: 'Injured person aged 20 to 30', ch_rain: 'In the rain', ch_dry: 'In clear weather',
  changeNote: 'These are patterns in the records. They do not prove what caused a death.',
  share: 'Share', shared: 'Link copied', shareFail: 'Copy the address from the address bar', surprise: 'Random crash', noScene: 'Your browser cannot draw the 3D road. Everything else still works.',
  sceneLabel: 'A moving 3D view of a Pakistani highway with the vehicles you chose.',

  brakeTitle: 'Could you stop in time?',
  brakeLead: 'A rickshaw has broken down ahead. Set your speed, then brake. Speeding is the cause noted for {p} of the people in our records.',
  vehicle: 'You are driving', speed: 'Speed', kmh: '{n} km/h', surface: 'Road', dry: 'Dry', wet: 'Wet', driver: 'Driver', alert: 'Alert', tired: 'Tired', phone: 'On the phone', gap: 'Rickshaw is ahead by', m: '{n} m',
  brakeNow: 'Brake now', braking: 'Braking', again: 'Brake again',
  wouldStop: 'You would stop with {n} m to spare', wouldHit: 'You would hit it at {n} km/h',
  stops: 'You stop with {n} m to spare', hits: 'You hit it at {n} km/h',
  hitsLike: 'That is like falling from {n} m.', stopsNote: 'Stopping takes {n} m and there are {g} m.', hitsNote: 'Stopping takes {n} m and there are {g} m.',
  safe: 'The fastest speed that still stops here is {n} km/h.', safeNone: 'At this distance, no speed is slow enough.',
  thinking: 'Before the brakes bite', brakingPart: 'While braking', rickshawAt: 'Rickshaw',
  brakeHow: 'How this is worked out', brakeHowText: 'Distance = speed × reaction time + speed² ÷ (2 × grip × 9.81). Reaction times are 1.0 s alert, 1.8 s tired and 2.5 s on the phone. Grip on a dry road is 0.70 for a car, 0.60 for a motorbike, 0.55 for a bus and 0.50 for a truck, and about 40% lower when wet. These are typical teaching values. Real brakes, tyres and loads differ.',

  mapTitle: 'Where the crashes are',
  mapLead: 'Rescue 1122 attended {n} road crashes in Punjab between {from} and {to}, about {d} a day.',
  byRate: 'Per 100,000 people', byCount: 'All crashes', byShare: 'Share of 1122 calls', perMonth: 'crashes a month for every 100,000 people', crashesIn: 'crashes in {d} days', ofCalls: 'of all 1122 calls are crashes',
  pick: 'Tap a district for its numbers.', rank: '{a} of {b} districts', rankLabel: 'Rank', perDay: 'Crashes a day', since: 'Crashes since October 2004', population: 'People (2023 census)', close: 'Close',
  disputed: 'Disputed territory', mapNote: 'District numbers are shown for Punjab, where Rescue 1122 publishes them. Lines on this map are not a position on any border.',
  ranking: 'All districts',
  gapTitle: 'Police records show about 1 crash in every {x}',
  gapLead: 'Punjab in 2024: crashes in police records, and crashes Rescue 1122 was sent to. Many of the crashes that 1122 attends are minor and never reach a police file.',
  police: 'Police', rescue: 'Rescue 1122',
  deathsTitle: 'Deaths recorded by Rescue 1122 in Punjab', deathsNote: '2025 runs to late December. The rescue service reported a rise of 19% over 2024.',
  yearTitle: 'People killed on the roads, police records, all Pakistan', yearNote: 'Police years ran from July to June until 2019-20. The source has no figures for July 2020 to December 2021.', killed: 'killed', injured: 'injured',
  provTitle: 'Crashes in police records, 2024', fatal: 'Fatal', nonfatal: 'Not fatal', all: 'All', province: 'Region',
  provNote: 'The regional figures add up to {n}. The newspaper that published them gives a lower national total, which does not match its own regional figures.',

  patTitle: 'Who gets hurt, when and how',
  patLead: '{n} people attended by Rescue 1122 in Rawalpindi district, {from} to {to}.',
  look: 'Look at', everyone: 'Everyone', groupVehicle: 'Crashes with a', groupPeople: 'People', groupWhen: 'When', s_day: 'By day (6 am to 6 pm)', s_night: 'By night (6 pm to 6 am)', s_rainy: 'In the rain', s_male: 'Men and boys', s_female: 'Women and girls',
  show: 'Show', mPeople: 'People', mDied: 'Deaths in 1,000', mSerious: 'Badly hurt in 1,000',
  kPeople: 'people attended', kDied: 'died, of every 1,000', kSerious: 'badly hurt, of every 1,000', kResponse: 'minutes to arrive, typically',
  truckTitle: 'Trucks: few of the injured, many of the dead', truckLead: 'Share of all people attended, and share of all deaths, for crashes that involved each vehicle. A crash with two kinds of vehicle counts in both.', ofPeople: 'of people attended', ofDeaths: 'of deaths',
  gridTitle: 'When people get hurt', gridLead: 'People attended, by weekday and hour.', least: 'Fewest', most: 'Most', gridCell: '{day}, {hour}: {n} people',
  hourTitle: 'Hour of the day', vehTitle: 'Vehicle involved', ageTitle: 'Age', causeTitle: 'Cause noted', monthTitle: 'Month', weatherTitle: 'Weather', weatherNote: 'Rain barely changes how badly people are hurt in these records.', monthNote: 'January to July were counted in four years, August to December in three.',
  few: 'too few', fewNote: 'Rates are hidden for groups of fewer than 50 people, where one death would swing them.', n: '{n} people',
  mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun',
  jan: 'Jan', feb: 'Feb', mar: 'Mar', apr: 'Apr', may: 'May', jun: 'Jun', jul: 'Jul', aug: 'Aug', sep: 'Sep', oct: 'Oct', nov: 'Nov', dec: 'Dec',

  dataTitle: 'Sources and limits',
  dataLead: 'Every number on this site comes from a public source or is worked out from one. The braking page is the one exception: it uses school physics.',
  testTitle: 'How good are the models?', testLead: 'They learned from {a} people (2020 to 2022). Then they were tested on {b} people from {from} to {to}, whom they had never seen. The versions on this site were afterwards trained on all the records in the same way.',
  t_auc: 'Telling who died from who lived', t_aucNote: '0.5 is a coin toss, 1 is perfect', t_ser: 'Telling badly hurt from lightly hurt', t_serNote: 'Weak: the records say little about what decides this', t_top: 'Deaths among the 10% rated most at risk', t_topNote: 'Picking 10% at random would find about 10%', t_log: 'Average error (log loss)', t_logNote: 'Lower is better. Giving everyone the average scores {n}',
  regression: 'Regression', boosted: 'Boosted trees', bothModels: 'Both together', range: '{a} to {b}',
  calTitle: 'When the models say 20 in 1,000, is it 20?', calLead: 'People in the test were grouped by their estimate. If the models are right, both bars in a pair are the same length.', said: 'Estimated deaths in 1,000', was: 'Real deaths in 1,000',
  impTitle: 'What the estimate of death depends on', impLead: 'How far the score falls when one topic is scrambled. The vehicles involved matter far more than everything else.', i_vehicles: 'Vehicles', i_time: 'Hour', i_cause: 'Cause', i_age: 'Age', i_people: 'People attended', i_season: 'Season', i_weather: 'Weather', i_sex: 'Sex', i_weekend: 'Weekend', none: 'none',
  limTitle: 'What this cannot tell you',
  lim1: 'The crash records cover one district, Rawalpindi. Other places may differ.', lim2: 'They only include crashes where someone called 1122. Crashes that nobody reported are missing.', lim3: 'The records do not say who was driving, walking or a passenger, who wore a helmet or how fast anyone went.', lim4: 'An estimate describes many people in similar crashes. It cannot predict what happens to one person.', lim5: 'For study only. Do not use it for medical, legal, insurance or emergency decisions.',
  srcTitle: 'Sources',
  s1: 'Road traffic accident records, Rescue 1122 Rawalpindi, January 2020 to July 2023', s1n: 'First published on Harvard Dataverse. Read from a copy on Kaggle that is marked public domain (CC0). Only totals and models are published here, never single records.',
  s2: 'District totals, Emergency Services Department, Government of the Punjab', s2n: 'Read from the official page, which is checked again twice a week. The 31 October 2026 totals come from a table printed by Pakistan Era.',
  s3: 'Rescue 1122 yearly totals, The Express Tribune, 27 December 2025', s3n: '', s4: 'Police figures by region for 2024, The News, 15 April 2025', s4n: '', s5: 'Police figures by year, National Transport Research Centre', s5n: '2006-07 to 2019-20 as listed on Wikipedia. 2022 and 2023 from the NTRC page.', s6: 'Population, 2023 census, Pakistan Bureau of Statistics', s6n: 'As listed on Wikipedia. Newer districts are counted with the district that Rescue 1122 reports them under.', s7: 'Boundaries, geoBoundaries (PBS tehsils, 2017)', s7n: 'Open Database License. Tehsils joined into today’s districts.',
  s8: 'Deadliest crashes on the home page, news reports', s8n: 'Found through Wikipedia’s list of traffic collisions, read on 25 December 2026. Each crash links to a news report. Crashes with an unclear place were left out.', s9: 'Coastlines, Natural Earth', s9n: 'Public domain, by way of world-atlas.',
  getTitle: 'Take the data', getLead: 'Free to reuse. Please name the sources above.', d_districts: 'Punjab districts', d_crashes: 'Deadliest crashes', d_patterns: 'Rawalpindi patterns', d_national: 'National figures', d_model: 'Both models', d_scores: 'Test results', code: 'Source code',
  about: 'SarakNama is a free, open-source project by Mustafa Waheed. The name joins sarak (road) and nama (chronicle), after the safarnama, the travel book.',
  idea: 'The idea of comparing two crash models live comes from accident-severity-3d by Sarah Haq and Armeen Asif. SarakNama shares no code, models or artwork with it.',
  licence: 'Code © 2026 Mustafa Waheed, MIT License. Data belongs to its sources.', emergency: 'In an emergency call Rescue 1122. On a motorway call 130.',
};

export type Key = keyof typeof en;

const ur: Record<Key, string> = {
  tagline: 'پاکستان کے ٹریفک حادثات، اصل ریکارڈ کی روشنی میں',
  navCheck: 'حادثہ جانچیں', navBrake: 'بریک', navMap: 'نقشہ', navPatterns: 'رجحانات', navData: 'ڈیٹا',
  navGlobe: 'گلوب', heroTitle: 'جہاں پاکستان کی سڑکیں جان لیتی ہیں', heroLead: '{n} حادثات، جن میں سے ہر ایک میں 10 یا زیادہ افراد جاں بحق ہوئے، ایک ہی گلوب پر۔', explore: 'گلوب دیکھیں', checkLink: 'حادثہ جانچیں',
  tollTitle: 'کم از کم {d} جانیں گئیں', tollText: 'یہ {y} سے اب تک کے ان {n} حادثات کی اموات ہیں۔ جہاں اموات زیادہ ہیں وہاں پن اونچی ہے۔ یہ فہرست خبروں سے بنی ہے اور مکمل نہیں۔',
  fireTitle: 'ایک آگ نے {d} جانیں لیں', fireText: '25 جون 2017 کو بہاولپور میں احمد پور شرقیہ کے قریب تیل کا ٹینکر الٹ گیا۔ لوگ تیل جمع کرنے کے لیے اکٹھے ہوئے تو اس میں آگ لگ گئی۔',
  dayTitle: 'پنجاب میں روزانہ {d} حادثات', dayText: 'خبروں کے پیچھے روز کے حادثات ہیں۔ {from} سے {to} کے دوران ریسکیو 1122 نے {n} حادثات پر امداد دی۔ جو ضلع جتنا اونچا ہے وہاں ہر 100,000 افراد پر حادثات اتنے ہی زیادہ ہیں۔',
  seeDistricts: 'تمام اضلاع دیکھیں', moreTitle: 'اب قریب سے دیکھیں', tileCheck: 'گاڑی، وقت یا موسم بدلیں اور دیکھیں خطرہ کیسے بدلتا ہے۔', tileBrake: '70 کلومیٹر فی گھنٹہ پر موٹر سائیکل کو خشک سڑک پر رکنے کے لیے {n} میٹر چاہییں۔',
  tileTruck: 'راولپنڈی کے ریکارڈ میں مرنے والے جو ٹرک کے حادثات میں تھے۔ کل متاثرین میں ایسے لوگ صرف {p} ہیں۔', tileTruckLink: 'رجحانات دیکھیں', tileGap: 'تقریباً ہر {x} میں سے 1 حادثہ پولیس ریکارڈ تک پہنچتا ہے', tileGapText: 'پنجاب 2024، ریسکیو 1122 کے حادثات کے مقابلے میں۔', tileGapLink: 'سادہ نقشہ کھولیں', tileOpen: 'مفت اور اوپن سورس', tileOpenText: 'کوڈ، ڈیٹا اور دونوں ماڈل آپ کے استعمال کے لیے ہیں۔', tileOpenLink: 'ماخذ اور ڈاؤن لوڈ',
  navHome: 'ہوم', titleHome: 'SarakNama: پاکستان میں ٹریفک حادثات', homeTitle: 'پاکستان میں ٹریفک حادثات', layerCrashes: 'بڑے حادثات', layerDistricts: 'پنجاب کے اضلاع',
  homeCrashes: '{y} سے اب تک خبروں میں آنے والے {n} حادثات جن میں 10 یا زیادہ افراد جاں بحق ہوئے۔ ان میں کم از کم {d} جانیں گئیں۔ یہ فہرست مکمل نہیں، اور پن صرف علاقہ دکھاتی ہے، اصل جگہ نہیں۔',
  homeDistricts: 'ہر 100,000 افراد پر ماہانہ حادثات جن پر ریسکیو 1122 پہنچی۔ جو ضلع جتنا اونچا ہے وہاں حادثات اتنے ہی زیادہ ہیں۔',
  search: 'جگہ تلاش کریں', noMatch: 'ایسی کوئی جگہ نہیں ملی۔ کسی شہر یا ضلع کا نام لکھیں۔', killedN: '{n} جاں بحق', injuredN: '{n} زخمی', oneCrash: '{date}', manyCrashes: '{n} حادثات، آخری {y} میں',
  k_fall: 'سڑک سے نیچے گری', k_collision: 'ٹکر', k_fire: 'آگ', k_overturn: 'الٹ گئی', k_water: 'پانی میں گری', k_train: 'ٹرین سے ٹکر',
  report: 'خبر', openMaps: 'میپس میں کھولیں', copied: 'لنک کاپی ہو گیا', prev: 'پچھلی جگہ', next: 'اگلی جگہ', recenter: 'پورا پاکستان دکھائیں', approx: 'پن کی جگہ تخمینی ہے۔ اموات وہ ہیں جو اس وقت رپورٹ ہوئیں۔',
  globeLabel: 'پاکستان پر مرکوز تھری ڈی گلوب، ہر جگہ کے لیے ایک پن کے ساتھ۔ تیر والے بٹن اسے گھماتے ہیں، جمع اور منفی سے زوم ہوتا ہے، ہوم کا بٹن پورا ملک دکھاتا ہے۔ فہرست میں یہی جگہیں ہیں۔',
  storyLabel: 'تھری ڈی گلوب جس پر ہر حادثے کی پن لگی ہے۔ سکرول کرنے سے گھومتا ہے۔ تمام جگہوں کی فہرست گلوب کے صفحے پر ہے۔',
  noGlobe: 'آپ کا براؤزر تھری ڈی گلوب نہیں دکھا سکتا۔ فہرست میں تمام جگہیں موجود ہیں۔', resize: 'پینل چھوٹا یا بڑا کریں', hintTouch: 'گھمانے کے لیے کھینچیں، زوم کے لیے چٹکی، پن کو دبائیں', hintMouse: 'گھمانے کے لیے کھینچیں، زوم کے لیے سکرول، پن پر کلک کریں',
  flatMap: 'سادہ نقشہ اور مکمل درجہ بندی', flatMapNote: 'پنجاب ضلع وار، پولیس کے اعداد، سال بہ سال اموات', details: 'حادثے کی مزید تفصیل', done: 'ٹھیک ہے', zoomIn: 'قریب کریں', zoomOut: 'دور کریں', showDetails: 'تفصیل دیکھیں',
  call: '1122 پر کال', callLabel: 'ریسکیو 1122 کو کال کریں', language: 'English', languageLabel: 'View in English', dark: 'گہرے رنگ', light: 'ہلکے رنگ', skip: 'براہ راست مواد پر جائیں',
  loading: 'لوڈ ہو رہا ہے', failed: 'یہ حصہ لوڈ نہیں ہو سکا۔ انٹرنیٹ دیکھ کر دوبارہ کوشش کریں۔', retry: 'دوبارہ کوشش کریں', table: 'جدول میں دیکھیں',

  checkTitle: 'ایسا حادثہ کتنا جان لیوا ہوتا ہے؟',
  checkLead: 'بتائیں کیا ہوا۔ دو ماڈل، جنہوں نے راولپنڈی میں ریسکیو 1122 کے {n} متاثرین کے ریکارڈ سے سیکھا ہے، آپ ہی کے فون یا کمپیوٹر پر فوراً جواب دیتے ہیں۔',
  involved: 'حادثے میں شامل گاڑیاں', twoBikes: 'دو موٹر سائیکلیں',
  hour: 'وقت', dayType: 'دن', weekday: 'کام کا دن', weekend: 'ہفتہ یا اتوار', season: 'موسم', winter: 'سردی', spring: 'بہار', summer: 'گرمی', autumn: 'خزاں',
  weather: 'آسمان', sunny: 'صاف', overcast: 'ابر آلود', rainy: 'بارش', age: 'زخمی کی عمر', sex: 'جنس', male: 'مرد', female: 'عورت',
  cause: 'ریسکیو ٹیم کی لکھی ہوئی وجہ', people: 'متاثرہ افراد', p1: '1', p2: '2', p3: '3 یا زیادہ',
  a_u20: '20 سے کم', a_20s: '20 تا 30', a_30s: '31 تا 40', a_40s: '41 تا 50', a_50p: '50 سے اوپر',
  c_speed: 'تیز رفتاری', c_careless: 'لاپرواہی', c_uturn: 'یو ٹرن', c_wrongturn: 'غلط موڑ', c_tyre: 'ٹائر پھٹنا', c_wheelie: 'ون ویلنگ', c_other: 'کوئی اور وجہ',
  v_motorbike: 'موٹر سائیکل', v_car: 'کار', v_rickshaw: 'رکشہ', v_van: 'وین', v_bus: 'بس', v_truck: 'ٹرک', v_tractor: 'ٹریکٹر', v_bicycle: 'سائیکل', v_cart: 'ریڑھا', v_train: 'ٹرین', v_other: 'دیگر',
  signBig: '1,000 میں سے {n} اموات', signBig0: '1,000 میں 1 سے کم موت',
  resultTitle: 'ایسے حادثات کے ہر 1,000 متاثرین میں سے',
  died: 'جاں بحق', serious: 'شدید زخمی', minor: 'معمولی زخمی', Died: 'جاں بحق', Serious: 'شدید زخمی', Minor: 'معمولی زخمی', under1: '1 سے کم',
  seriousMeans: 'شدید زخمی سے مراد ہڈی ٹوٹنا، سر کی چوٹ یا ریڑھ کی ہڈی کی چوٹ ہے۔ اموات وہ ہیں جو ریسکیو کے ریکارڈ میں درج ہوئیں۔ بعد میں ہسپتال میں ہونے والی اموات غالباً اس میں شامل نہیں۔',
  vsMore: 'یہ اوسط (1,000 میں {avg} اموات) سے {x} گنا ہے۔', vsLess: 'اوسط 1,000 میں {avg} اموات ہے، یعنی ایسے حادثات عام حادثات سے کم جان لیوا ہیں۔', vsSame: 'یہ اوسط (1,000 میں {avg} اموات) کے قریب ہے۔',
  modelsSay: 'دونوں ماڈلوں کے جواب: {a} اور {b} اموات۔', modelsSame: 'دونوں ماڈلوں کا جواب ایک ہی ہے: {a}۔',
  alikeDay: 'اصل میں کیا ہوا: ریکارڈ میں {n} افراد دن کے وقت بالکل انہی گاڑیوں کے حادثات میں متاثر ہوئے۔ ان میں سے {d} جاں بحق ہوئے۔',
  alikeNight: 'اصل میں کیا ہوا: ریکارڈ میں {n} افراد رات کے وقت بالکل انہی گاڑیوں کے حادثات میں متاثر ہوئے۔ ان میں سے {d} جاں بحق ہوئے۔',
  alikeNone: 'ریکارڈ میں بالکل ایسی گاڑیوں کے حادثات کے 10 سے بھی کم متاثرین ہیں، اس لیے اسے صرف موٹا اندازہ سمجھیں۔',
  changeTitle: 'ایک چیز بدل کر دیکھیں', changeLead: 'اگر صرف ایک بات مختلف ہوتی تو 1,000 میں کتنی اموات ہوتیں۔ آزمانے کے لیے دبائیں۔',
  ch_without: '{v} کے بغیر', ch_with: '{v} کے ساتھ', ch_truckFor: '{v} کی جگہ ٹرک', ch_busFor: '{v} کی جگہ بس', ch_byDay: 'دوپہر 1 بجے', ch_byNight: 'رات 1 بجے', ch_older: 'زخمی کی عمر 50 سے اوپر', ch_younger: 'زخمی کی عمر 20 تا 30', ch_rain: 'بارش میں', ch_dry: 'صاف موسم میں',
  changeNote: 'یہ ریکارڈ میں نظر آنے والے رجحانات ہیں۔ ان سے موت کی وجہ ثابت نہیں ہوتی۔',
  share: 'شیئر کریں', shared: 'لنک کاپی ہو گیا', shareFail: 'ایڈریس بار سے لنک کاپی کریں', surprise: 'کوئی بھی حادثہ', noScene: 'آپ کا براؤزر سڑک کا تھری ڈی منظر نہیں دکھا سکتا۔ باقی سب کچھ کام کرتا ہے۔',
  sceneLabel: 'پاکستانی شاہراہ کا چلتا ہوا تھری ڈی منظر، آپ کی چنی ہوئی گاڑیوں کے ساتھ۔',

  brakeTitle: 'کیا آپ وقت پر رک پائیں گے؟',
  brakeLead: 'آگے ایک رکشہ خراب کھڑا ہے۔ رفتار چنیں، پھر بریک لگائیں۔ ہمارے ریکارڈ میں {p} متاثرین کے حادثے کی وجہ تیز رفتاری لکھی گئی۔',
  vehicle: 'آپ چلا رہے ہیں', speed: 'رفتار', kmh: '{n} کلومیٹر فی گھنٹہ', surface: 'سڑک', dry: 'خشک', wet: 'گیلی', driver: 'ڈرائیور', alert: 'چوکس', tired: 'تھکا ہوا', phone: 'فون پر', gap: 'رکشے کا فاصلہ', m: '{n} میٹر',
  brakeNow: 'بریک لگائیں', braking: 'بریک لگ رہی ہے', again: 'دوبارہ بریک لگائیں',
  wouldStop: 'آپ {n} میٹر پہلے رک جائیں گے', wouldHit: 'ٹکر {n} کلومیٹر فی گھنٹہ پر ہو گی',
  stops: 'آپ {n} میٹر پہلے رک گئے', hits: 'ٹکر {n} کلومیٹر فی گھنٹہ پر ہوئی',
  hitsLike: 'یہ {n} میٹر کی بلندی سے گرنے کے برابر ہے۔', stopsNote: 'رکنے کے لیے {n} میٹر چاہییں، فاصلہ {g} میٹر ہے۔', hitsNote: 'رکنے کے لیے {n} میٹر چاہییں، فاصلہ {g} میٹر ہے۔',
  safe: 'یہاں رک سکنے کی زیادہ سے زیادہ رفتار {n} کلومیٹر فی گھنٹہ ہے۔', safeNone: 'اتنے کم فاصلے پر کوئی رفتار محفوظ نہیں۔',
  thinking: 'بریک لگنے سے پہلے', brakingPart: 'بریک لگنے کے دوران', rickshawAt: 'رکشہ',
  brakeHow: 'یہ حساب کیسے ہوا', brakeHowText: 'فاصلہ = رفتار × ردعمل کا وقت + رفتار کا مربع ÷ (2 × گرفت × 9.81)۔ ردعمل کا وقت: چوکس 1.0 سیکنڈ، تھکا ہوا 1.8 سیکنڈ، فون پر 2.5 سیکنڈ۔ خشک سڑک پر گرفت: کار 0.70، موٹر سائیکل 0.60، بس 0.55، ٹرک 0.50، اور گیلی سڑک پر تقریباً 40 فیصد کم۔ یہ سمجھانے کے لیے عام قدریں ہیں۔ اصل بریک، ٹائر اور وزن مختلف ہوتے ہیں۔',

  mapTitle: 'حادثات کہاں ہوتے ہیں',
  mapLead: 'ریسکیو 1122 نے {from} سے {to} کے دوران پنجاب میں {n} ٹریفک حادثات پر امداد دی، یعنی روزانہ تقریباً {d}۔',
  byRate: 'ہر 100,000 افراد پر', byCount: 'کل حادثات', byShare: '1122 کی کالوں میں حصہ', perMonth: 'حادثات ماہانہ، ہر 100,000 افراد پر', crashesIn: 'حادثات، {d} دنوں میں', ofCalls: '1122 کی کالیں ٹریفک حادثات کی ہیں',
  pick: 'کسی ضلع کے اعداد دیکھنے کے لیے اسے دبائیں۔', rank: '{b} اضلاع میں {a}واں نمبر', rankLabel: 'درجہ', perDay: 'روزانہ حادثات', since: 'اکتوبر 2004 سے اب تک حادثات', population: 'آبادی (مردم شماری 2023)', close: 'بند کریں',
  disputed: 'متنازع علاقہ', mapNote: 'ضلع وار اعداد پنجاب کے ہیں، جہاں ریسکیو 1122 انہیں شائع کرتی ہے۔ نقشے کی لکیریں کسی سرحد پر کوئی مؤقف نہیں ہیں۔',
  ranking: 'تمام اضلاع',
  gapTitle: 'پولیس کے ریکارڈ میں تقریباً ہر {x} میں سے 1 حادثہ',
  gapLead: 'پنجاب 2024: پولیس ریکارڈ کے حادثات، اور وہ حادثات جن پر ریسکیو 1122 پہنچی۔ 1122 کے بہت سے حادثات معمولی ہوتے ہیں اور پولیس تک نہیں پہنچتے۔',
  police: 'پولیس', rescue: 'ریسکیو 1122',
  deathsTitle: 'پنجاب میں ریسکیو 1122 کی درج کردہ اموات', deathsNote: '2025 کے اعداد دسمبر کے آخر تک کے ہیں۔ ریسکیو سروس کے مطابق یہ 2024 سے 19 فیصد زیادہ ہیں۔',
  yearTitle: 'سڑکوں پر جاں بحق افراد، پولیس ریکارڈ، پورا پاکستان', yearNote: '2019-20 تک پولیس کا سال جولائی سے جون تک تھا۔ جولائی 2020 سے دسمبر 2021 کے اعداد ماخذ میں موجود نہیں۔', killed: 'جاں بحق', injured: 'زخمی',
  provTitle: 'پولیس ریکارڈ کے حادثات، 2024', fatal: 'جان لیوا', nonfatal: 'غیر جان لیوا', all: 'کل', province: 'علاقہ',
  provNote: 'علاقوں کے اعداد کا مجموعہ {n} ہے۔ جس اخبار نے یہ شائع کیے اس نے ملک کا کل اس سے کم لکھا ہے، جو اس کے اپنے اعداد سے میل نہیں کھاتا۔',

  patTitle: 'کون زخمی ہوتا ہے، کب اور کیسے',
  patLead: 'ضلع راولپنڈی میں ریسکیو 1122 کے {n} متاثرین، {from} سے {to} تک۔',
  look: 'دیکھیں', everyone: 'سب لوگ', groupVehicle: 'گاڑی کے لحاظ سے', groupPeople: 'افراد', groupWhen: 'کب', s_day: 'دن (صبح 6 تا شام 6)', s_night: 'رات (شام 6 تا صبح 6)', s_rainy: 'بارش میں', s_male: 'مرد اور لڑکے', s_female: 'خواتین اور لڑکیاں',
  show: 'دکھائیں', mPeople: 'افراد', mDied: '1,000 میں اموات', mSerious: '1,000 میں شدید زخمی',
  kPeople: 'متاثرہ افراد', kDied: 'جاں بحق، ہر 1,000 میں', kSerious: 'شدید زخمی، ہر 1,000 میں', kResponse: 'منٹ میں عموماً ایمبولینس پہنچی',
  truckTitle: 'ٹرک: زخمیوں میں کم، مرنے والوں میں زیادہ', truckLead: 'ہر گاڑی کے حادثات کا کل متاثرین میں حصہ، اور کل اموات میں حصہ۔ جس حادثے میں دو طرح کی گاڑیاں ہوں وہ دونوں میں گنا جاتا ہے۔', ofPeople: 'متاثرین میں حصہ', ofDeaths: 'اموات میں حصہ',
  gridTitle: 'لوگ کب زخمی ہوتے ہیں', gridLead: 'متاثرہ افراد، دن اور گھنٹے کے لحاظ سے۔', least: 'سب سے کم', most: 'سب سے زیادہ', gridCell: '{day}، {hour}: {n} افراد',
  hourTitle: 'دن کا وقت', vehTitle: 'شامل گاڑی', ageTitle: 'عمر', causeTitle: 'درج شدہ وجہ', monthTitle: 'مہینہ', weatherTitle: 'آسمان', weatherNote: 'ان ریکارڈ میں بارش سے چوٹ کی شدت میں کوئی خاص فرق نہیں پڑتا۔', monthNote: 'جنوری تا جولائی چار سال کے ہیں، اگست تا دسمبر تین سال کے۔',
  few: 'بہت کم', fewNote: '50 سے کم افراد کے گروہوں کی شرح نہیں دکھائی جاتی، کیونکہ وہاں ایک موت سے شرح بہت بدل جاتی ہے۔', n: '{n} افراد',
  mon: 'پیر', tue: 'منگل', wed: 'بدھ', thu: 'جمعرات', fri: 'جمعہ', sat: 'ہفتہ', sun: 'اتوار',
  jan: 'جنوری', feb: 'فروری', mar: 'مارچ', apr: 'اپریل', may: 'مئی', jun: 'جون', jul: 'جولائی', aug: 'اگست', sep: 'ستمبر', oct: 'اکتوبر', nov: 'نومبر', dec: 'دسمبر',

  dataTitle: 'ماخذ اور حدود',
  dataLead: 'اس سائٹ کا ہر عدد کسی عوامی ماخذ سے لیا گیا ہے یا اسی سے نکالا گیا ہے۔ صرف بریک والا صفحہ مختلف ہے: وہ اسکول کی فزکس سے چلتا ہے۔',
  testTitle: 'ماڈل کتنے اچھے ہیں؟', testLead: 'انہوں نے {a} افراد (2020 تا 2022) سے سیکھا۔ پھر انہیں {from} سے {to} کے {b} افراد پر آزمایا گیا جنہیں انہوں نے پہلے نہیں دیکھا تھا۔ اس سائٹ کے ماڈل بعد میں اسی طریقے سے پورے ریکارڈ پر تیار کیے گئے۔',
  t_auc: 'مرنے اور بچنے والوں میں فرق کرنا', t_aucNote: '0.5 سکہ اچھالنے کے برابر، 1 مکمل درست', t_ser: 'شدید اور معمولی زخمی میں فرق کرنا', t_serNote: 'کمزور: ریکارڈ میں اس کا فیصلہ کرنے والی معلومات کم ہیں', t_top: 'سب سے زیادہ خطرے والے 10 فیصد میں اموات', t_topNote: 'بغیر سوچے 10 فیصد چنیں تو تقریباً 10 فیصد ملیں گی', t_log: 'اوسط غلطی (log loss)', t_logNote: 'کم بہتر ہے۔ سب کو اوسط دینے پر {n}',
  regression: 'ریگریشن', boosted: 'بوسٹڈ ٹریز', bothModels: 'دونوں ملا کر', range: '{a} تا {b}',
  calTitle: 'جب ماڈل 1,000 میں 20 کہے تو کیا واقعی 20 ہوتے ہیں؟', calLead: 'آزمائش کے افراد کو اندازے کے لحاظ سے گروہوں میں بانٹا گیا۔ ماڈل درست ہوں تو جوڑے کی دونوں پٹیاں برابر ہوں گی۔', said: 'اندازہ، 1,000 میں اموات', was: 'اصل، 1,000 میں اموات',
  impTitle: 'موت کا اندازہ کن باتوں پر ہے', impLead: 'ایک موضوع کو گڈمڈ کرنے سے نتیجہ کتنا گرتا ہے۔ شامل گاڑیاں باقی ہر چیز سے کہیں زیادہ اہم ہیں۔', i_vehicles: 'گاڑیاں', i_time: 'گھنٹہ', i_cause: 'وجہ', i_age: 'عمر', i_people: 'متاثرہ افراد', i_season: 'موسم', i_weather: 'آسمان', i_sex: 'جنس', i_weekend: 'چھٹی کا دن', none: 'کچھ نہیں',
  limTitle: 'یہ سائٹ کیا نہیں بتا سکتی',
  lim1: 'حادثات کا ریکارڈ صرف ضلع راولپنڈی کا ہے۔ دوسری جگہوں پر صورتحال مختلف ہو سکتی ہے۔', lim2: 'اس میں صرف وہ حادثات ہیں جن کے لیے 1122 کو کال کی گئی۔ جن کی اطلاع نہیں دی گئی وہ شامل نہیں۔', lim3: 'ریکارڈ یہ نہیں بتاتا کہ کون چلا رہا تھا، پیدل تھا یا سواری تھا، ہیلمٹ کس نے پہنا تھا یا رفتار کتنی تھی۔', lim4: 'اندازہ ایک جیسے حادثات کے بہت سے لوگوں کے بارے میں ہے۔ یہ کسی ایک شخص کے بارے میں پیشگوئی نہیں۔', lim5: 'صرف مطالعے کے لیے ہے۔ طبی، قانونی، انشورنس یا ہنگامی فیصلوں کے لیے استعمال نہ کریں۔',
  srcTitle: 'ماخذ',
  s1: 'ٹریفک حادثات کا ریکارڈ، ریسکیو 1122 راولپنڈی، جنوری 2020 تا جولائی 2023', s1n: 'پہلی بار Harvard Dataverse پر شائع ہوا۔ یہاں Kaggle کی اس نقل سے لیا گیا جس پر پبلک ڈومین (CC0) درج ہے۔ یہاں صرف مجموعے اور ماڈل شائع ہیں، کسی فرد کا ریکارڈ نہیں۔',
  s2: 'ضلع وار اعداد، ایمرجنسی سروسز ڈیپارٹمنٹ، حکومت پنجاب', s2n: 'سرکاری صفحے سے لیے گئے، جسے ہفتے میں دو بار دیکھا جاتا ہے۔ 31 اکتوبر 2026 کے اعداد Pakistan Era کے شائع کردہ جدول سے ہیں۔',
  s3: 'ریسکیو 1122 کے سالانہ اعداد، ایکسپریس ٹریبیون، 27 دسمبر 2025', s3n: '', s4: 'پولیس کے علاقائی اعداد 2024، دی نیوز، 15 اپریل 2025', s4n: '', s5: 'پولیس کے سالانہ اعداد، نیشنل ٹرانسپورٹ ریسرچ سینٹر', s5n: '2006-07 تا 2019-20 ویکیپیڈیا کے مطابق۔ 2022 اور 2023 NTRC کے صفحے سے۔', s6: 'آبادی، مردم شماری 2023، ادارہ شماریات پاکستان', s6n: 'ویکیپیڈیا کے مطابق۔ نئے اضلاع اسی ضلع میں گنے گئے ہیں جس میں ریسکیو 1122 انہیں شمار کرتی ہے۔', s7: 'حدود، geoBoundaries (PBS تحصیلیں، 2017)', s7n: 'Open Database License۔ تحصیلوں کو جوڑ کر آج کے اضلاع بنائے گئے۔',
  s8: 'ہوم پیج کے بڑے حادثات، خبریں', s8n: 'یہ ویکیپیڈیا کی ٹریفک حادثات کی فہرست سے ملے، جو 25 دسمبر 2026 کو پڑھی گئی۔ ہر حادثے کے ساتھ خبر کا لنک ہے۔ جن کی جگہ واضح نہیں تھی وہ شامل نہیں۔', s9: 'ساحلی لکیریں، Natural Earth', s9n: 'پبلک ڈومین، world-atlas کے ذریعے۔',
  getTitle: 'ڈیٹا حاصل کریں', getLead: 'دوبارہ استعمال کی اجازت ہے۔ براہ کرم اوپر دیے گئے ماخذ کا نام لکھیں۔', d_districts: 'پنجاب کے اضلاع', d_crashes: 'بڑے حادثات', d_patterns: 'راولپنڈی کے رجحانات', d_national: 'قومی اعداد', d_model: 'دونوں ماڈل', d_scores: 'آزمائش کے نتائج', code: 'سورس کوڈ',
  about: 'سڑک نامہ مصطفیٰ وحید کا مفت اور اوپن سورس منصوبہ ہے۔ نام سفرنامے کی طرز پر ہے: سڑک کی کہانی۔',
  idea: 'دو ماڈلوں کا براہ راست موازنہ کرنے کا خیال سارہ حق اور ارمین آصف کے accident-severity-3d سے آیا۔ سڑک نامہ میں اس کا کوئی کوڈ، ماڈل یا تصویر شامل نہیں۔',
  licence: 'کوڈ © 2026 Mustafa Waheed، MIT License۔ ڈیٹا اپنے ماخذ کی ملکیت ہے۔', emergency: 'ہنگامی صورت میں ریسکیو 1122 کو کال کریں۔ موٹروے پر 130 ملائیں۔',
};

const words = { en, ur };
export type T = (key: Key, fill?: Record<string, string | number>) => string;

export function translator(lang: Lang): T {
  return (key, fill) => {
    const text = words[lang][key];
    return fill ? text.replace(/\{(\w+)\}/g, (_, k: string) => String(fill[k] ?? '')) : text;
  };
}

export const both = words;
export const LangContext = createContext<{ lang: Lang; t: T }>({ lang: 'en', t: translator('en') });
export const useT = () => useContext(LangContext);

const grouped = new Intl.NumberFormat('en-US');
export const num = (n: number, digits = 0) => (digits ? n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }) : grouped.format(Math.round(n)));
export const pct = (n: number, digits = 0) => `${num(n * 100, digits)}%`;

export function hourName(h: number, lang: Lang) {
  const twelve = h % 12 || 12;
  if (lang === 'en') return `${twelve} ${h < 12 ? 'am' : 'pm'}`;
  const part = h < 4 ? 'رات' : h < 12 ? 'صبح' : h < 16 ? 'دوپہر' : h < 19 ? 'شام' : 'رات';
  return `${part} ${twelve} بجے`;
}

const MONTHS: Key[] = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
/** "2026-11-30" as a date people read */
export function dayName(iso: string, lang: Lang) {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${lang === 'en' ? LONG[m - 1] : ur[MONTHS[m - 1]]} ${y}`;
}
