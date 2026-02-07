// Department to Faculty mapping
export const DEPARTMENT_FACULTY_MAP: Record<string, string> = {
  // Faculty of Engineering and Technology
  'Computer Science and Engineering': 'Faculty of Engineering and Technology',
  'Industrial and Production Engineering': 'Faculty of Engineering and Technology',
  'Petroleum and Mining Engineering': 'Faculty of Engineering and Technology',
  'Chemical Engineering': 'Faculty of Engineering and Technology',
  'Electrical and Electronic Engineering': 'Faculty of Engineering and Technology',
  'Biomedical Engineering': 'Faculty of Engineering and Technology',
  'Textile Engineering': 'Faculty of Engineering and Technology',

  // Faculty of Science
  'Physics': 'Faculty of Science',
  'Chemistry': 'Faculty of Science',
  'Mathematics': 'Faculty of Science',
  'Applied Statistics and Data Science': 'Faculty of Science',

  // Faculty of Life Science
  'Microbiology': 'Faculty of Life Science',
  'Fisheries and Marine Bioscience': 'Faculty of Life Science',
  'Genetic Engineering and Biotechnology': 'Faculty of Life Science',
  'Biochemistry and Molecular Biology': 'Faculty of Life Science',
  'Environmental Science and Technology': 'Faculty of Life Science',
  'Pharmacy': 'Faculty of Life Science',

  // Faculty of Nutrition and Food Science
  'Nutrition and Food Technology': 'Faculty of Nutrition and Food Science',
  'Food Engineering (Former Agro Product Processing Technology)': 'Faculty of Nutrition and Food Science',

  // Faculty of Agriculture
  'Climate and Disaster Management': 'Faculty of Agriculture',
  'Agricultural Economics': 'Faculty of Agriculture',

  // Faculty of Health Science
  'Physical Education and Sports Science': 'Faculty of Health Science',
  'Physiotherapy and Rehabilitation': 'Faculty of Health Science',
  'Nursing and Health Science': 'Faculty of Health Science',

  // Faculty of Arts and Humanities
  'English': 'Faculty of Arts and Humanities',

  // Faculty of Business Studies
  'Accounting and Information Systems': 'Faculty of Business Studies',
  'Management': 'Faculty of Business Studies',
  'Finance and Banking': 'Faculty of Business Studies',
  'Marketing': 'Faculty of Business Studies',

  // Faculty of Veterinary and Animal Sciences
  'Medicine, Surgery and Theriogenology': 'Faculty of Veterinary and Animal Sciences',
  'Microbiology and Hygiene': 'Faculty of Veterinary and Animal Sciences',
  'Anatomy and Histology': 'Faculty of Veterinary and Animal Sciences',
  'Pharmacology': 'Faculty of Veterinary and Animal Sciences',
  'Physiology and Biochemistry': 'Faculty of Veterinary and Animal Sciences',
  'Animal Breeding and Genetics': 'Faculty of Veterinary and Animal Sciences',
  'Dairy and Poultry Science': 'Faculty of Veterinary and Animal Sciences',
  'Pathology and Parasitology': 'Faculty of Veterinary and Animal Sciences',
  'Animal Science and Nutrition': 'Faculty of Veterinary and Animal Sciences',
};

export const FACULTIES = [
  'Faculty of Engineering and Technology',
  'Faculty of Science',
  'Faculty of Life Science',
  'Faculty of Nutrition and Food Science',
  'Faculty of Agriculture',
  'Faculty of Health Science',
  'Faculty of Arts and Humanities',
  'Faculty of Business Studies',
  'Faculty of Veterinary and Animal Sciences',
];

export const getFacultyForDepartment = (department: string | null): string | null => {
  if (!department) return null;
  return DEPARTMENT_FACULTY_MAP[department] || null;
};

export const getDepartmentsInFaculty = (faculty: string): string[] => {
  return Object.entries(DEPARTMENT_FACULTY_MAP)
    .filter(([_, fac]) => fac === faculty)
    .map(([dept]) => dept);
};
