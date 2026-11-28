package com.medicare.doctor.config;

import com.medicare.doctor.model.Doctor;
import com.medicare.doctor.model.Hospital;
import com.medicare.doctor.repository.DoctorRepository;
import com.medicare.doctor.repository.HospitalRepository;
import com.medicare.doctor.service.AvailabilityService;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

/**
 * OPTIONAL sample catalogue. Disabled by default so a fresh installation starts empty.
 * Enable with medicare.seed.sample-data=true (or SEED_SAMPLE_DATA=true) to load fictional hospitals and doctors.
 *
 * Seeds DEMO data (fictional hospitals and doctors). Safe to run on every start:
 * - hospitals / doctors are only created when missing (matched by name / email),
 * - doctors created by an older version of the project are linked to a hospital and get the new profile fields,
 * - every doctor always has open slots for the next 7 days.
 * Replace this with real data (or the admin APIs) in production.
 */
@Component
@ConditionalOnProperty(name = "medicare.seed.sample-data", havingValue = "true")
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {
    private final DoctorRepository doctors;
    private final HospitalRepository hospitals;
    private final AvailabilityService availability;

    // name, type, address, area, city, state, pincode, lat, lng, phone, rating, reviews, emergency, hours, specialties, about
    private static final String[][] HOSPITALS = {
            {"MediCare Heart Centre", "Super-speciality Hospital", "Plot 12, Benz Circle, MG Road", "Benz Circle", "Vijayawada", "Andhra Pradesh", "520010", "16.4985", "80.6525", "0866-2400100", "4.8", "1240", "true", "Open 24 hours", "Cardiology,Cardiac Surgery,Orthopedics,General Medicine,Pulmonology", "Advanced cardiac care with a 24x7 cath lab, ICU and emergency cardiac response."},
            {"MediCare City Clinic", "Clinic", "4-21, Labbipet Main Road", "Labbipet", "Vijayawada", "Andhra Pradesh", "520010", "16.5050", "80.6440", "0866-2400200", "4.4", "610", "false", "Mon-Sat 8:00 AM - 8:00 PM", "Dermatology,Pediatrics,General Medicine", "Neighbourhood clinic for families: skin, child health and everyday illnesses."},
            {"Sunrise Multispeciality Hospital", "Multi-speciality Hospital", "NH-16 Service Road, Gunadala", "Gunadala", "Vijayawada", "Andhra Pradesh", "520004", "16.5340", "80.6600", "0866-2400300", "4.6", "1830", "true", "Open 24 hours", "General Medicine,Gastroenterology,Neurology,Urology,Emergency Care", "200-bed hospital with 24x7 emergency, diagnostics lab and day-care surgery."},
            {"LifeLine Women & Children's Hospital", "Specialty Hospital", "22-1-5, Governorpet", "Governorpet", "Vijayawada", "Andhra Pradesh", "520002", "16.5170", "80.6200", "0866-2400400", "4.7", "960", "true", "Open 24 hours", "Gynecology,Pediatrics,Neonatology,Fertility Care", "Maternity, fertility and neonatal ICU under one roof."},
            {"Amaravati Neuro & Ortho Institute", "Super-speciality Hospital", "Brodipet 2nd Line", "Brodipet", "Guntur", "Andhra Pradesh", "522002", "16.3067", "80.4365", "0863-2400500", "4.5", "720", "true", "Open 24 hours", "Neurology,Orthopedics,Psychiatry,Physiotherapy", "Brain, spine and joint-replacement centre with rehab and mental-health clinic."},
            {"Krishna Eye & ENT Care", "Specialty Clinic", "Patamata Lanka Road", "Patamata", "Vijayawada", "Andhra Pradesh", "520010", "16.4950", "80.6750", "0866-2400600", "4.3", "540", "false", "Mon-Sat 9:00 AM - 7:00 PM", "Ophthalmology,ENT", "Laser eye surgery, cataract and ENT day-care."},
            {"Godavari Super Speciality Hospital", "Super-speciality Hospital", "Road No. 12, Banjara Hills", "Banjara Hills", "Hyderabad", "Telangana", "500034", "17.4126", "78.4482", "040-24000700", "4.9", "3150", "true", "Open 24 hours", "Cardiology,Neurology,Gastroenterology,Endocrinology,Oncology,Transplant", "Tertiary-care referral hospital with transplant and oncology programmes."},
            {"Bay City Medical Centre", "Multi-speciality Hospital", "MVP Main Road, Sector 6", "MVP Colony", "Visakhapatnam", "Andhra Pradesh", "530017", "17.7415", "83.3330", "0891-2400800", "4.2", "480", "true", "Open 24 hours", "General Medicine,Pulmonology,Dermatology", "Coastal city hospital with a respiratory care unit and 24x7 casualty."},
            {"Nirmal Dental & Skin Clinic", "Clinic", "Moghalrajpuram Main Road", "Moghalrajpuram", "Vijayawada", "Andhra Pradesh", "520010", "16.5110", "80.6320", "0866-2400900", "4.1", "310", "false", "Mon-Sat 10:00 AM - 8:00 PM", "Dentistry,Dermatology", "Dental implants, orthodontics and cosmetic dermatology."}
    };

    // name, email, specialization, qualification, hospital index, phone, fee, onlineFee, modes, experience, rating, reviews, languages, about
    private static final String[][] DOCTORS = {
            {"Dr. Anil Sharma", "doctor@medicare.com", "Cardiology", "MD, DM Cardiology", "0", "9876500001", "800", "600", "ONLINE,OFFLINE", "18", "4.8", "412", "English, Hindi, Telugu", "Interventional cardiologist focused on heart attack, blood pressure and preventive cardiology."},
            {"Dr. Priya Reddy", "doctor2@medicare.com", "Dermatology", "MD Dermatology", "1", "9876500002", "600", "450", "ONLINE,OFFLINE", "11", "4.6", "268", "English, Telugu", "Treats acne, eczema, hair fall and skin allergies."},
            {"Dr. Ravi Kumar", "ravi.kumar@medicare.com", "Orthopedics", "MS Orthopedics", "0", "9876500003", "700", "500", "ONLINE,OFFLINE", "14", "4.5", "190", "English, Telugu, Hindi", "Joint pain, sports injuries and fracture care."},
            {"Dr. Sneha Rao", "sneha.rao@medicare.com", "Pediatrics", "MD Pediatrics", "1", "9876500004", "500", "400", "ONLINE,OFFLINE", "9", "4.7", "330", "English, Telugu", "Child health, vaccination and growth monitoring."},
            {"Dr. Kiran Varma", "kiran.varma@medicare.demo", "General Medicine", "MBBS, MD General Medicine", "2", "9876500005", "400", "300", "ONLINE,OFFLINE", "15", "4.4", "521", "English, Telugu", "Fever, infections, diabetes and lifestyle diseases."},
            {"Dr. Meera Nair", "meera.nair@medicare.demo", "Gastroenterology", "MD, DM Gastroenterology", "2", "9876500006", "900", "700", "ONLINE,OFFLINE", "12", "4.6", "210", "English, Malayalam, Telugu", "Acidity, liver and digestive disorders; endoscopy."},
            {"Dr. Suresh Babu", "suresh.babu@medicare.demo", "Neurology", "MD, DM Neurology", "2", "9876500007", "1000", "800", "ONLINE,OFFLINE", "20", "4.7", "305", "English, Telugu", "Migraine, epilepsy, stroke and nerve disorders."},
            {"Dr. Prakash Iyer", "prakash.iyer@medicare.demo", "Urology", "MS, MCh Urology", "2", "9876500008", "900", "700", "ONLINE,OFFLINE", "18", "4.5", "175", "English, Tamil, Telugu", "Kidney stones, prostate and urinary problems."},
            {"Dr. Lakshmi Prasad", "lakshmi.prasad@medicare.demo", "Gynecology", "MS Obstetrics & Gynaecology", "3", "9876500009", "700", "500", "ONLINE,OFFLINE", "16", "4.8", "640", "English, Telugu", "Pregnancy care, PCOS and women's health."},
            {"Dr. Rohit Menon", "rohit.menon@medicare.demo", "Pediatrics", "MD Pediatrics, DCH", "3", "9876500010", "550", "400", "ONLINE,OFFLINE", "10", "4.5", "280", "English, Malayalam, Hindi", "Newborn and child illnesses."},
            {"Dr. Venkat Rao", "venkat.rao@medicare.demo", "Neurology", "MD, DM Neurology", "4", "9876500011", "900", "700", "ONLINE,OFFLINE", "17", "4.5", "240", "English, Telugu", "Stroke recovery, headache and spine-related nerve problems."},
            {"Dr. Anusha Chowdary", "anusha.chowdary@medicare.demo", "Orthopedics", "MS Orthopedics", "4", "9876500012", "800", "600", "ONLINE,OFFLINE", "12", "4.4", "175", "English, Telugu", "Knee and hip replacement, arthritis."},
            {"Dr. Imran Shaikh", "imran.shaikh@medicare.demo", "Psychiatry", "MD Psychiatry", "4", "9876500013", "800", "700", "ONLINE,OFFLINE", "9", "4.6", "150", "English, Hindi, Urdu", "Anxiety, depression, sleep and stress management."},
            {"Dr. Divya Krishnan", "divya.krishnan@medicare.demo", "Ophthalmology", "MS Ophthalmology", "5", "9876500014", "600", "450", "ONLINE,OFFLINE", "13", "4.3", "360", "English, Telugu", "Cataract, glaucoma and vision correction."},
            {"Dr. Harish Patel", "harish.patel@medicare.demo", "ENT", "MS ENT", "5", "9876500015", "600", "450", "ONLINE,OFFLINE", "15", "4.2", "295", "English, Hindi, Gujarati", "Sinus, throat, ear and hearing problems."},
            {"Dr. Karthik Subramanian", "karthik.s@medicare.demo", "Cardiology", "DM Cardiology", "6", "9876500016", "1500", "1200", "ONLINE,OFFLINE", "22", "4.9", "880", "English, Telugu, Tamil", "Complex cardiac cases, bypass and valve disease."},
            {"Dr. Farah Khan", "farah.khan@medicare.demo", "Endocrinology", "MD, DM Endocrinology", "6", "9876500017", "1100", "900", "ONLINE,OFFLINE", "13", "4.7", "190", "English, Hindi, Urdu", "Diabetes, thyroid and hormone disorders."},
            {"Dr. Nandini Rao", "nandini.rao@medicare.demo", "Pulmonology", "MD Pulmonary Medicine", "7", "9876500018", "700", "500", "ONLINE,OFFLINE", "11", "4.2", "140", "English, Telugu", "Asthma, COPD and breathing problems."},
            {"Dr. Sandeep Joshi", "sandeep.joshi@medicare.demo", "General Medicine", "MBBS, MD", "7", "9876500019", "450", "300", "ONLINE,OFFLINE", "14", "4.1", "410", "English, Hindi, Telugu", "General physician for fever, infections and check-ups."},
            {"Dr. Pooja Verma", "pooja.verma@medicare.demo", "Dentistry", "BDS, MDS", "8", "9876500020", "400", "250", "ONLINE,OFFLINE", "8", "4.4", "230", "English, Telugu", "Root canal, braces and cosmetic dentistry."},
            {"Dr. Aditya Rao", "aditya.rao@medicare.demo", "Dermatology", "MD Dermatology", "8", "9876500021", "500", "350", "ONLINE,OFFLINE", "7", "4.3", "190", "English, Telugu", "Acne, pigmentation and hair treatments."},
            {"Dr. Shalini Das", "shalini.das@medicare.demo", "General Medicine", "MBBS, DNB", "1", "9876500022", "350", "250", "ONLINE,OFFLINE", "10", "4.3", "260", "English, Hindi, Bengali", "Family physician for everyday illnesses and follow-ups."}
    };

    @Override
    public void run(String... args) {
        List<Hospital> hs = seedHospitals();
        for (String[] r : DOCTORS) {
            Hospital h = hs.get(Integer.parseInt(r[4]));
            Doctor d = doctors.findByEmailIgnoreCase(r[1]).orElseGet(Doctor::new);
            boolean isNew = d.getId() == null;
            if (isNew) {
                d.setName(r[0]); d.setEmail(r[1]); d.setSpecialization(r[2]); d.setQualification(r[3]);
                d.setPhone(r[5]); d.setConsultationFee(new BigDecimal(r[6]));
            }
            // fill only what is missing so values edited in the app are never overwritten
            if (d.getHospitalId() == null) { d.setHospitalId(h.getId()); d.setFacility(h.getName()); }
            if (d.getOnlineFee() == null) d.setOnlineFee(new BigDecimal(r[7]));
            if (d.getConsultationModes() == null) d.setConsultationModes(r[8]);
            if (d.getExperienceYears() == null) d.setExperienceYears(Integer.valueOf(r[9]));
            if (d.getRating() == null) d.setRating(Double.valueOf(r[10]));
            if (d.getReviewCount() == null) d.setReviewCount(Integer.valueOf(r[11]));
            if (d.getLanguages() == null) d.setLanguages(r[12]);
            if (d.getAbout() == null) d.setAbout(r[13]);
            doctors.save(d);
        }
        topUpSlots();
    }

    private List<Hospital> seedHospitals() {
        List<Hospital> out = new ArrayList<>();
        for (String[] r : HOSPITALS) {
            Hospital h = hospitals.findByNameIgnoreCase(r[0]).orElseGet(() -> {
                Hospital n = new Hospital();
                n.setName(r[0]); n.setType(r[1]); n.setAddress(r[2]); n.setArea(r[3]); n.setCity(r[4]);
                n.setState(r[5]); n.setPincode(r[6]);
                n.setLatitude(Double.parseDouble(r[7])); n.setLongitude(Double.parseDouble(r[8]));
                n.setPhone(r[9]); n.setRating(Double.parseDouble(r[10])); n.setReviewCount(Integer.parseInt(r[11]));
                n.setEmergency24x7(Boolean.parseBoolean(r[12])); n.setOpenHours(r[13]);
                n.setSpecialties(r[14]); n.setAbout(r[15]);
                return hospitals.save(n);
            });
            out.add(h);
        }
        return out;
    }

    /** Keeps the demo realistic: every doctor always has slots for today and the next 6 days. */
    private void topUpSlots() {
        int n = 0;
        for (Doctor d : doctors.findByActiveTrueOrderByNameAsc()) {
            for (int day = 0; day < 7; day++) {
                LocalDate date = LocalDate.now().plusDays(day);
                availability.generate(d.getId(), date, LocalTime.of(9, 0), LocalTime.of(13, 0), 30);
                availability.generate(d.getId(), date, LocalTime.of(15, 0), LocalTime.of(17, 0), 30);
                if (n % 2 == 0) availability.generate(d.getId(), date, LocalTime.of(18, 0), LocalTime.of(20, 0), 30);
            }
            n++;
        }
    }
}
