-- Add faculty column to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS faculty text;

-- Add approved_by_super_admin column to track if admin was approved by admin@just.edu.bd
ALTER TABLE public.role_requests ADD COLUMN IF NOT EXISTS approver_is_super_admin boolean DEFAULT false;

-- Create department to faculty mapping table
CREATE TABLE IF NOT EXISTS public.department_faculty_mapping (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    department text NOT NULL UNIQUE,
    faculty text NOT NULL,
    created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.department_faculty_mapping ENABLE ROW LEVEL SECURITY;

-- Everyone can view the mapping
CREATE POLICY "Everyone can view department faculty mapping" 
ON public.department_faculty_mapping 
FOR SELECT 
USING (true);

-- Only admin can modify
CREATE POLICY "Admin can insert department faculty mapping" 
ON public.department_faculty_mapping 
FOR INSERT 
WITH CHECK (is_admin(auth.uid()));

CREATE POLICY "Admin can update department faculty mapping" 
ON public.department_faculty_mapping 
FOR UPDATE 
USING (is_admin(auth.uid()));

CREATE POLICY "Admin can delete department faculty mapping" 
ON public.department_faculty_mapping 
FOR DELETE 
USING (is_admin(auth.uid()));

-- Insert all department to faculty mappings
INSERT INTO public.department_faculty_mapping (department, faculty) VALUES
-- Faculty of Engineering and Technology
('Computer Science and Engineering', 'Faculty of Engineering and Technology'),
('Industrial and Production Engineering', 'Faculty of Engineering and Technology'),
('Petroleum and Mining Engineering', 'Faculty of Engineering and Technology'),
('Chemical Engineering', 'Faculty of Engineering and Technology'),
('Electrical and Electronic Engineering', 'Faculty of Engineering and Technology'),
('Biomedical Engineering', 'Faculty of Engineering and Technology'),
('Textile Engineering', 'Faculty of Engineering and Technology'),

-- Faculty of Science
('Physics', 'Faculty of Science'),
('Chemistry', 'Faculty of Science'),
('Mathematics', 'Faculty of Science'),
('Applied Statistics and Data Science', 'Faculty of Science'),

-- Faculty of Life Science
('Microbiology', 'Faculty of Life Science'),
('Fisheries and Marine Bioscience', 'Faculty of Life Science'),
('Genetic Engineering and Biotechnology', 'Faculty of Life Science'),
('Biochemistry and Molecular Biology', 'Faculty of Life Science'),
('Environmental Science and Technology', 'Faculty of Life Science'),
('Pharmacy', 'Faculty of Life Science'),

-- Faculty of Nutrition and Food Science
('Nutrition and Food Technology', 'Faculty of Nutrition and Food Science'),
('Food Engineering (Former Agro Product Processing Technology)', 'Faculty of Nutrition and Food Science'),

-- Faculty of Agriculture
('Climate and Disaster Management', 'Faculty of Agriculture'),
('Agricultural Economics', 'Faculty of Agriculture'),

-- Faculty of Health Science
('Physical Education and Sports Science', 'Faculty of Health Science'),
('Physiotherapy and Rehabilitation', 'Faculty of Health Science'),
('Nursing and Health Science', 'Faculty of Health Science'),

-- Faculty of Arts and Humanities
('English', 'Faculty of Arts and Humanities'),

-- Faculty of Business Studies
('Accounting and Information Systems', 'Faculty of Business Studies'),
('Management', 'Faculty of Business Studies'),
('Finance and Banking', 'Faculty of Business Studies'),
('Marketing', 'Faculty of Business Studies'),

-- Faculty of Veterinary and Animal Sciences
('Medicine, Surgery and Theriogenology', 'Faculty of Veterinary and Animal Sciences'),
('Microbiology and Hygiene', 'Faculty of Veterinary and Animal Sciences'),
('Anatomy and Histology', 'Faculty of Veterinary and Animal Sciences'),
('Pharmacology', 'Faculty of Veterinary and Animal Sciences'),
('Physiology and Biochemistry', 'Faculty of Veterinary and Animal Sciences'),
('Animal Breeding and Genetics', 'Faculty of Veterinary and Animal Sciences'),
('Dairy and Poultry Science', 'Faculty of Veterinary and Animal Sciences'),
('Pathology and Parasitology', 'Faculty of Veterinary and Animal Sciences'),
('Animal Science and Nutrition', 'Faculty of Veterinary and Animal Sciences')
ON CONFLICT (department) DO NOTHING;