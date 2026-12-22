require('dotenv').config();
const bcrypt=require('bcryptjs'); const pool=require('./pool');
const {SOURCES}=require('../config/sources');
const samples=[
 ['Startup Weekend Baku','SUP VC','hackathon','Komandanı qur, ideyanı sına və mentorlarla startup layihəni inkişaf etdir.','Mentorluq və pitch imkanı','Azerbaijan','On-site','2027-01-22','https://www.startupweekend.org/','{}',['startup','pitch','teamwork']],
 ['UNICEF Youth Volunteer Network','UNICEF','volunteer','Gənclərlə bağlı təşəbbüslərdə iştirak və yerli icmalara töhfə imkanı.','Könüllülük təcrübəsi','Azerbaijan','Hybrid','2027-01-28','https://www.unicef.org/','{}',['communication','community']],
 ['Erasmus+ Student Exchange','Erasmus+','exchange','Avropa universitetlərində mübadilə imkanları. Rəsmi universitet elanlarını ayrıca yoxlayın.','Mübadilə proqramı','Europe','On-site','2027-02-15','https://erasmus-plus.ec.europa.eu/','{}',['english','adaptability']],
 ['Future Skills Internship','Azercell','internship','Rəqəmsal məhsullar və texnologiya üzrə təcrübə nümunəsi. Aktiv vakansiyanı təşkilatın saytında yoxlayın.','Təcrübə','Azerbaijan','Hybrid','2027-02-10','https://www.azercell.com/','{}',['technology','communication']],
 ['DAAD Scholarship Information','DAAD','scholarship','Almaniyada təhsil və maliyyə dəstəyi imkanlarının rəsmi məlumat portalı.','Təqaüd məlumatı','Germany','On-site','2027-03-31','https://www.daad.de/en/','{}',['academic','english']],
 ['Digital Product Design Learning','Youth Foundation','training','UI/UX və məhsul düşüncəsi üzrə təlim imkanları üçün nümunə kataloq qeydi.','Təlim','Azerbaijan','Online',null,'https://youthfoundation.az/','{}',['design','figma','ui/ux']]
];
(async()=>{
 const adminEmail=String(process.env.ADMIN_EMAIL||'').trim().toLowerCase();
 const adminPassword=process.env.ADMIN_PASSWORD;
 // Bootstrap the configured development/admin account. The configured password is
 // hashed with bcrypt and refreshed from .env on each container start.
 if(adminEmail && adminPassword) {
   if(adminPassword==='ChangeThisAdminPassword123!') throw new Error('Set your own ADMIN_PASSWORD in .env.');
   if(adminPassword.length < 12) throw new Error('ADMIN_PASSWORD must contain at least 12 characters.');
   const hash=await bcrypt.hash(adminPassword,12);
   await pool.query(
     `INSERT INTO users(name,email,password_hash,role)
      VALUES('Platform Admin',$1,$2,'admin')
      ON CONFLICT(email) DO UPDATE SET
        name='Platform Admin', password_hash=EXCLUDED.password_hash, role='admin', updated_at=NOW()`,
     [adminEmail,hash]
   );
   console.log(`Admin account ready: ${adminEmail}`);
 }
 for(const s of SOURCES){
   const old=await pool.query('UPDATE sources SET source_type=\'html\' WHERE url IN ($1,$2) AND source_type=\'manual\' RETURNING id',[s.url,s.url+'/']);
   if(!old.rowCount) await pool.query("INSERT INTO sources(name,url,source_type) SELECT $1::varchar,$2::text,'html' WHERE NOT EXISTS (SELECT 1 FROM sources WHERE url IN ($2,$3))",[s.name,s.url,s.url+'/']);
 }
 const count=await pool.query('SELECT COUNT(*)::int AS n FROM opportunities');
 if(count.rows[0].n===0){ for(const s of samples){ await pool.query(`INSERT INTO opportunities(title,organization,category,description,benefits,country,format,deadline,application_url,eligibility,skills,status) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,'pending')`,['[NÜMUNƏ] '+s[0],...s.slice(1)]); } console.log('Inserted illustrative opportunities as PENDING; none are represented as verified.'); }
 await pool.end(); console.log('Seed completed.');
})().catch(async e=>{console.error(e);await pool.end();process.exit(1)});
