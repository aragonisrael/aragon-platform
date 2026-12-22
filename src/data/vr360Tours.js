const BUNNY_CDN = 'https://vz-7a218cb2-c19.b-cdn.net'

export const VR360_HLS_BASE = BUNNY_CDN

export function vr360PlaylistUrl(guid) {
  return `${BUNNY_CDN}/${guid}/playlist.m3u8`
}

export function vr360ThumbUrl(guid) {
  return `${BUNNY_CDN}/${guid}/thumbnail.jpg`
}

const CC_BY_30 = {
  label: 'CC BY 3.0',
  href: 'https://creativecommons.org/licenses/by/3.0/',
}
const CC_BY_SA_30 = {
  label: 'CC BY-SA 3.0',
  href: 'https://creativecommons.org/licenses/by-sa/3.0/',
}
const CC_BY_SA_40 = {
  label: 'CC BY-SA 4.0',
  href: 'https://creativecommons.org/licenses/by-sa/4.0/',
}
const CC_BY_SA_30_IGO = {
  label: 'CC BY-SA 3.0 IGO',
  href: 'https://creativecommons.org/licenses/by-sa/3.0/igo/',
}
const CC0 = {
  label: 'CC0',
  href: 'https://creativecommons.org/publicdomain/zero/1.0/',
}
const NASA_MEDIA = {
  label: 'NASA',
  href: 'https://www.nasa.gov/nasa-brand-center/images-and-media/',
}

export const VR360_TOURS = [
  {
    id: 'paraglide-slovenia',
    title: 'מצנח רחיפה מעל עמק בסלובניה',
    guid: 'd050e137-607f-468d-ba49-3e7be757cc6c',
    blurb:
      'אנחנו מרחפים בשקט מעל עמק ירוק בסלובניה, בלי מנוע — רק רוח וכנף. חפשו: נהר מתפתל וכפר קטן למטה.',
    credit: {
      text: 'Sokole ONE / Stan Sokol, Wikimedia Commons',
      license: CC_BY_30,
      sourceHref:
        'https://commons.wikimedia.org/wiki/File:2021_06_12_PARA_360_Tolmin_SokoleONE_-_UP_Kangri.webm',
    },
  },
  {
    id: 'alaska-glaciers',
    title: 'טיסה מעל קרחוני אלסקה',
    guid: 'aef552e9-3165-409b-81c7-b796357f1419',
    blurb:
      'טסים מעל נהרות קרח ענקיים באלסקה. הקרחונים זזים לאט־לאט, כמו נהר קפוא. חפשו: סדקים כחולים בקרח.',
    credit: {
      text: 'NASA Goddard / NASA SVS',
      license: NASA_MEDIA,
      sourceHref: 'https://svs.gsfc.nasa.gov/13711/',
      note: 'אין בכך אישור של NASA למוצר זה.',
    },
  },
  {
    id: 'ankara-historic',
    title: 'מקום היסטורי באנקרה',
    guid: '27947539-e793-4939-83b8-15b2166c40bc',
    blurb:
      'מבקרים במתחם היסטורי גדול באנקרה, בירת טורקיה, עם חצר ענקית ועמודי אבן. חפשו: מגדלים בפינות החצר.',
    credit: {
      text: '360TR, Wikimedia Commons',
      license: CC_BY_30,
      sourceHref:
        'https://commons.wikimedia.org/wiki/File:An%C4%B1tkabir_(Atat%C3%BCrk)_360_Derece_Video_Panorama_Gezinti_-_360_Degree_Video.webm',
    },
  },
  {
    id: 'knights-parade',
    title: 'מצעד אבירים',
    guid: 'e5129fd9-c9be-49e3-b2b6-fb05cc190a0f',
    blurb:
      'אבירים בשריון צועדים בעיר עתיקה בשוודיה, כמו לפני מאות שנים. חפשו: מגנים ודגלים צבעוניים.',
    credit: {
      text: 'Jan Ainali, Wikimedia Commons',
      license: CC_BY_SA_40,
      sourceHref:
        'https://commons.wikimedia.org/wiki/File:Hundra_knektars_marsch_p%C3%A5_Forum_Vulgaris.webm',
    },
  },
  {
    id: 'nyc-cruise',
    title: 'שייט בניו יורק',
    guid: '1759187e-4985-467a-b50d-fb7084192529',
    blurb:
      'שטים על המים מול קו הרקיע של ניו יורק. חפשו: גשר גדול ובניינים גבוהים מכל הצדדים.',
    credit: {
      text: 'The New York Times, Wikimedia Commons',
      license: CC_BY_30,
      sourceHref:
        'https://commons.wikimedia.org/wiki/File:See_Why_New_York%E2%80%99s_Ferries_Are_So_Popular_(360_degrees).webm',
    },
  },
  {
    id: 'slovenia-peak',
    title: 'על פסגת הר בסלובניה',
    guid: '5de135d0-74ce-4dd0-9602-9f00ff5590a7',
    blurb:
      'עומדים על פסגת הר גבוה בסלובניה, מעל העננים. חפשו: פסגות נוספות בכל כיוון שתסתובבו.',
    credit: {
      text: 'Bojan Pintar, Wikimedia Commons',
      license: CC_BY_30,
      sourceHref: 'https://commons.wikimedia.org/wiki/File:%C5%A0kraltica_360.webm',
    },
  },
  {
    id: 'australia-lighthouse',
    title: 'מגדלור על חוף אוסטרליה',
    guid: '77661919-440c-4d68-a722-6981b4eacbe3',
    blurb:
      'מגדלור לבן על חוף הים באוסטרליה, שמכוון ספינות בלילה. חפשו: גלים מתנפצים על הסלעים.',
    credit: {
      text: 'GlennsYouTube',
      license: CC_BY_30,
      sourceHref: 'https://commons.wikimedia.org/wiki/Category:360-degree_videos',
    },
  },
  {
    id: 'nz-forest',
    title: 'שביל ביער בניו זילנד',
    guid: '13666546-e7e1-4067-83f5-4004f18516ec',
    blurb:
      'רוכבים בשביל צר בתוך יער ירוק בניו זילנד. חפשו: גשרים קטנים ועצים ענקיים.',
    credit: {
      text: '360 New Zealand Ltd, Wikimedia Commons',
      license: CC_BY_SA_30,
      sourceHref:
        'https://commons.wikimedia.org/wiki/File:3-mins-in-360_on_The_Old_Ghost_Road.webm',
    },
  },
  {
    id: 'subway-car',
    title: 'בתוך רכבת תחתית',
    guid: '798d7080-1a93-4392-8a78-2d7d92250547',
    blurb:
      'נוסעים בתוך קרון רכבת תחתית מתחת לאדמה. חפשו: נוסעים, ידיות אחיזה ומפת תחנות.',
    credit: {
      text: 'Svetlov Artem, Wikimedia Commons',
      license: CC0,
      sourceHref:
        'https://commons.wikimedia.org/wiki/File:Moscow_metro_train_Sokolniki_interior_shot_on_spherical_camera_2023-03.MP4.webm',
    },
  },
  {
    id: 'moon-orbit',
    title: 'טסים סביב הירח',
    guid: 'c0d1b62a-4088-4d7f-89eb-d9cc08a849ca',
    blurb:
      'טסים עם חללית סביב הירח ורואים את כדור הארץ מרחוק. חפשו: מכתשים על פני הירח.',
    credit: {
      text: 'NASA Goddard / NASA SVS',
      license: NASA_MEDIA,
      sourceHref: 'https://svs.gsfc.nasa.gov/',
      note: 'אין בכך אישור של NASA למוצר זה.',
    },
  },
  {
    id: 'orion-nebula',
    title: 'טיסה בערפילית אוריון',
    guid: '2928b308-a29a-42ee-886b-6357c3e94b38',
    blurb:
      'טיסה בתוך ענן גז ואבק בחלל, שבו נולדים כוכבים חדשים. חפשו: כוכבים זוהרים בתוך הענן.',
    credit: {
      text: 'NASA, ESA, STScI',
      license: NASA_MEDIA,
      sourceHref:
        'https://science.nasa.gov/asset/hubble/flight-through-the-orion-nebula-in-visible-and-infrared-light-360-video/',
      note: 'אין בכך אישור של NASA למוצר זה.',
    },
  },
  {
    id: 'bennu-asteroid',
    title: 'החללית והאסטרואיד בננו',
    guid: '9554aec3-b586-4ec1-bce7-238379c7ca7f',
    blurb:
      'חללית קטנה מתקרבת לאסטרואיד בננו כדי לאסוף ממנו דגימה. חפשו: את זרוע החללית נוגעת בסלע.',
    credit: {
      text: 'NASA Goddard / NASA SVS',
      license: NASA_MEDIA,
      sourceHref: 'https://svs.gsfc.nasa.gov/13733/',
      note: 'אין בכך אישור של NASA למוצר זה.',
    },
  },
  {
    id: 'black-hole',
    title: 'מקיפים חור שחור',
    guid: 'd4b15757-a39d-49cb-a3b3-43941abbd8dd',
    blurb:
      'מקיפים חור שחור — מקום בחלל שמושך אליו הכול, אפילו אור. חפשו: טבעת האור המסתובבת סביבו.',
    credit: {
      text: 'NASA Goddard / NASA SVS',
      license: NASA_MEDIA,
      sourceHref: 'https://svs.gsfc.nasa.gov/14576',
      note: 'אין בכך אישור של NASA למוצר זה.',
    },
  },
  {
    id: 'moving-stars',
    title: 'הכוכבים זזים',
    guid: '957aa1d5-4214-496e-acbd-c5613144ce36',
    cropLetterbox: true,
    blurb:
      'הכוכבים בשמיים זזים לאט־לאט, והסרטון מאיץ את הזמן. חפשו: כוכבים שעוברים זה ליד זה.',
    credit: {
      text: 'ESA/Gaia/DPAC',
      license: CC_BY_SA_30_IGO,
      sourceHref: 'https://sci.esa.int/web/gaia/-/60224-parallax-and-proper-motion-on-the-sky',
    },
  },
  {
    id: 'solar-eclipse',
    title: 'ליקוי חמה מלא',
    guid: 'a5fc1879-b834-4ab2-946e-a7d9dbf576c6',
    blurb:
      'הירח עובר בדיוק מול השמש והיום הופך ללילה לכמה דקות. חפשו: את טבעת האור סביב הירח.',
    credit: {
      text: 'Alejandro Sanchez, Wikimedia Commons',
      license: CC_BY_30,
      sourceHref:
        'https://commons.wikimedia.org/wiki/File:360_Video_of_the_total_eclipse_Aug_21_2017_at_Mud_lake_Idaho.webm',
    },
  },
  {
    id: 'plant-cell',
    title: 'מסע בתוך תא צמח',
    guid: 'cfbbccf4-ad63-4939-85ed-e5d793473625',
    blurb:
      'נכנסים לתוך תא של צמח ורואים את החלקים הזעירים שעובדים בתוכו. חפשו: את החלקים הירוקים שמייצרים מזון מהשמש.',
    credit: {
      text: 'Plant Energy Biology, Wikimedia Commons',
      license: CC_BY_30,
      sourceHref:
        'https://commons.wikimedia.org/wiki/File:Virtual_Plant_Cell-_Cell_Explore,_2018._VPC_360%C2%B0_video_by_Plant_Energy_Biology.webm',
    },
  },
]
