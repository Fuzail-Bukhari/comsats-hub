import axios from 'axios';
import * as cheerio from 'cheerio';
import { createClient } from '@supabase/supabase-js';
import 'dotenv/config';

// Initialize Supabase with the service role key
const supabase = createClient(
  process.env.VITE_SUPABASE_URL!,
  process.env.VITE_SUPABASE_SERVICE_ROLE_KEY!
);

interface FacultyProfile {
  name: string;
  designation: string;
  department: string;
  image_url: string;
  research_interests: string[];
  hecapproved: boolean;
  profilelink: string;
}

console.log("Starting faculty scraping...");

async function scrapeComsatsFaculty() {
  const url = 'https://www.cuiatd.edu.pk/computer-engineering/faculty-profiles-ce/';
  const { data } = await axios.get(url);
  console.log("Fetched faculty page successfully.");

  const $ = cheerio.load(data);
  const facultyProfiles: FacultyProfile[] = [];

  $('.faculty-item').each((index, element) => {
    console.log(`Processing faculty ${index + 1}...`);

    const $faculty = $(element);

    const name = $faculty.find('.faculty-name').text().trim();
    const designation = $faculty.find('.faculty-designation').text().trim();
    const image = $faculty.find('.faculty_picture img').attr('src') || '';
    const research_interests = $faculty
      .find('.faculty-interests')
      .text()
      .split(',')
      .map(i => i.trim())
      .filter(i => i);
    
    // ✅ Extract HEC Approval Status
    const hecapproved = $faculty.find('.hec-supervisor-badge').length > 0;

    // ✅ Extract Profile Link
    const profilelink = $faculty.find('.faculty-actions a').attr('href') || '';

    facultyProfiles.push({
      name,
      designation,
      department: 'Computer Science',
      image_url: image,
      research_interests,
      hecapproved,
      profilelink
    });

    console.log(`Extracted: ${name}, ${designation}, HEC Approved: ${hecapproved}`);
  });

  console.log(`Scraped ${facultyProfiles.length} faculty members.`);

  // Insert into Supabase
  console.log("Inserting data into Supabase...");
  const { data: inserted, error } = await supabase
    .from('faculties')
    .insert(facultyProfiles)
    .select();

  if (error) {
    console.error("Error inserting faculty:", error);
  } else {
    console.log(`Successfully inserted ${inserted.length} faculty members into Supabase.`);
  }
}

scrapeComsatsFaculty();
