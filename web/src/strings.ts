import type { Language } from '../../shared/settings.ts'

const en = {
  home: 'Home',
  formulation: 'Color Formulation',
  references: 'Color References',
  paste: 'Printing Paste',
  fabrics: 'Fabrics',
  recipes: 'Recipe Library',
  materials: 'Materials',
  documents: 'Documents',
  history: 'History',
  settings: 'Settings',

  formulationAbout: 'Build and adjust a formulation for a target color.',
  referencesAbout: 'Pantone codes and your own color standards, with the recipes made for each.',
  pasteAbout: 'Calculate printing-paste recipes, starting with transparent water-based paste.',
  fabricsAbout: 'Fabric details and the adjustments made for each one.',
  recipesAbout: 'All saved formulations and paste recipes in one place.',
  materialsAbout: 'Colorants, bases, pastes, auxiliaries and suppliers.',
  documentsAbout: 'Technical data sheets and other references.',
  historyAbout: 'Recent work, earlier versions and variations.',

  groupWork: 'Work',
  groupLibrary: 'Library',
  mainMenu: 'Main menu',
  menu: 'Menu',

  homeIntro: 'Start something new or go back to your saved work.',
  newFormulation: 'New color formulation',
  newPaste: 'New printing-paste recipe',
  quickAccess: 'Quick access',
  recentWork: 'Recent work',
  noRecentWork: 'Your recently saved recipes will appear here.',

  notBuiltYet: 'This section is not ready yet',
  notBuiltYetDetail: 'It will be added in build stage {stage}.',
  backHome: 'Back to Home',

  language: 'Language',
  languageHint: 'Changing the language never changes saved recipes, codes or results.',
  savedWork: 'Saved work',
  dataFolder: 'Data folder',
  dataFolderHint: 'All your work is saved here. To make a backup, close ColorLab and copy this folder.',

  damagedFile: 'The file {file} is damaged. ColorLab has not changed it. Default settings are in use, and new settings cannot be saved.',
  saveFailed: 'Your language choice was not saved. Check that the ColorLab window is still open, then choose again.',
  notRunning: 'ColorLab is not running. Double-click Start ColorLab, then reload this page.',
}

export type StringKey = keyof typeof en

const ar: Record<StringKey, string> = {
  home: 'الرئيسية',
  formulation: 'تركيب الألوان',
  references: 'مراجع الألوان',
  paste: 'عجينة الطباعة',
  fabrics: 'الأقمشة',
  recipes: 'مكتبة الوصفات',
  materials: 'الخامات والملونات',
  documents: 'المستندات الفنية',
  history: 'سجل الأعمال',
  settings: 'الإعدادات',

  formulationAbout: 'تحضير تركيبة لون مستهدف وتعديلها.',
  referencesAbout: 'أكواد Pantone ومراجعك اللونية الخاصة، مع الوصفات المرتبطة بكل منها.',
  pasteAbout: 'حساب وصفات عجينة الطباعة، بدءًا بالعجينة الشفافة المائية (Water-based).',
  fabricsAbout: 'بيانات الأقمشة والتعديلات التي تمت لكل قماش.',
  recipesAbout: 'كل التركيبات ووصفات العجينة المحفوظة في مكان واحد.',
  materialsAbout: 'الملونات والقواعد والعجائن والمواد المساعدة والموردون.',
  documentsAbout: 'النشرات الفنية (Data sheets) والمراجع الأخرى.',
  historyAbout: 'أحدث الأعمال والإصدارات السابقة والتعديلات.',

  groupWork: 'العمل',
  groupLibrary: 'المكتبة',
  mainMenu: 'القائمة الرئيسية',
  menu: 'القائمة',

  homeIntro: 'ابدأ عملًا جديدًا أو ارجع إلى أعمالك المحفوظة.',
  newFormulation: 'تركيبة لون جديدة',
  newPaste: 'وصفة عجينة طباعة جديدة',
  quickAccess: 'وصول سريع',
  recentWork: 'أحدث الأعمال',
  noRecentWork: 'ستظهر هنا الوصفات التي حفظتها مؤخرًا.',

  notBuiltYet: 'هذا القسم غير جاهز بعد',
  notBuiltYetDetail: 'ستتم إضافته في مرحلة البناء رقم {stage}.',
  backHome: 'العودة إلى الرئيسية',

  language: 'اللغة',
  languageHint: 'تغيير اللغة لا يغيّر الوصفات أو الأكواد أو النتائج المحفوظة.',
  savedWork: 'الأعمال المحفوظة',
  dataFolder: 'مجلد البيانات',
  dataFolderHint: 'كل أعمالك محفوظة هنا. لعمل نسخة احتياطية، أغلق ColorLab ثم انسخ هذا المجلد.',

  damagedFile: 'الملف {file} تالف. لم يغيّره ColorLab. يتم الآن استخدام الإعدادات الافتراضية، ولا يمكن حفظ إعدادات جديدة.',
  saveFailed: 'لم يتم حفظ اختيار اللغة. تأكد من أن نافذة ColorLab ما زالت مفتوحة، ثم اختر مرة أخرى.',
  notRunning: 'ColorLab لا يعمل. انقر مرتين على Start ColorLab ثم أعد تحميل هذه الصفحة.',
}

export const strings: Record<Language, Record<StringKey, string>> = { ar, en }
