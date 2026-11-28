package com.medicare.doctor.catalog;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * Maps what a patient types (a disease, symptom or condition) to the medical speciality that treats it.
 * Used for "disease based" hospital and doctor search. Kept in code so it needs no extra table.
 */
public final class DiseaseCatalog {
    private DiseaseCatalog() {}

    public record Condition(String name, String specialization, String icon, List<String> keywords) {}

    private static Condition c(String name, String spec, String icon, String... kw) {
        return new Condition(name, spec, icon, List.of(kw));
    }

    public static final List<Condition> ALL = List.of(
            c("Heart problems", "Cardiology", "\u2764\uFE0F", "chest pain", "heart", "hypertension", "high bp", "blood pressure", "palpitation", "cholesterol", "heart attack"),
            c("Skin & hair", "Dermatology", "\uD83E\uDDF4", "acne", "rash", "eczema", "psoriasis", "hair fall", "itching", "allergy", "pimples", "skin"),
            c("Bone & joint pain", "Orthopedics", "\uD83E\uDDB4", "fracture", "back pain", "knee pain", "arthritis", "sprain", "spine", "joint", "shoulder"),
            c("Child health", "Pediatrics", "\uD83D\uDC76", "kids", "vaccination", "newborn", "baby", "child", "growth", "infant"),
            c("Diabetes & thyroid", "Endocrinology", "\uD83E\uDE78", "diabetes", "sugar", "thyroid", "hormone", "obesity", "pcos"),
            c("Fever, cold & infections", "General Medicine", "\uD83E\uDD12", "fever", "cold", "cough", "flu", "viral", "typhoid", "malaria", "dengue", "infection", "weakness"),
            c("Breathing & lungs", "Pulmonology", "\uD83E\uDEC1", "asthma", "breathing", "shortness of breath", "copd", "lungs", "tuberculosis", "wheezing"),
            c("Brain & nerves", "Neurology", "\uD83E\uDDE0", "migraine", "headache", "stroke", "epilepsy", "seizure", "numbness", "dizziness", "nerve"),
            c("Stomach & digestion", "Gastroenterology", "\uD83E\uDD62", "stomach pain", "acidity", "gastric", "liver", "jaundice", "ulcer", "constipation", "vomiting", "ibs"),
            c("Pregnancy & women's health", "Gynecology", "\uD83E\uDD30", "pregnancy", "period", "menstrual", "fertility", "pcod", "gynec", "antenatal", "delivery"),
            c("Eye care", "Ophthalmology", "\uD83D\uDC41\uFE0F", "eye", "vision", "cataract", "glaucoma", "blurred vision", "spectacles", "red eye"),
            c("Ear, nose & throat", "ENT", "\uD83D\uDC42", "ear pain", "sinus", "tonsil", "throat", "hearing", "nose bleed", "snoring"),
            c("Dental care", "Dentistry", "\uD83E\uDDB7", "tooth", "teeth", "dental", "gum", "cavity", "root canal", "braces"),
            c("Mental wellbeing", "Psychiatry", "\uD83E\uDDD8", "depression", "anxiety", "stress", "sleep", "insomnia", "panic", "mental"),
            c("Urology & kidney", "Urology", "\uD83D\uDCA7", "kidney stone", "urine", "uti", "prostate", "kidney", "bladder")
    );

    /** Specialities that treat the given text; empty when the text matches nothing. */
    public static List<String> specializationsFor(String text) {
        if (text == null || text.trim().length() < 2) return List.of();
        String t = text.trim().toLowerCase(Locale.ROOT);
        Set<String> out = new LinkedHashSet<>();
        for (Condition cond : ALL) {
            String spec = cond.specialization().toLowerCase(Locale.ROOT);
            boolean hit = phraseIn(t, spec) || wordStartsWith(spec, t) || wordStartsWith(cond.name().toLowerCase(Locale.ROOT), t);
            if (!hit) {
                for (String k : cond.keywords()) {
                    if (phraseIn(t, k) || wordStartsWith(k, t)) { hit = true; break; }
                }
            }
            if (hit) out.add(cond.specialization());
        }
        return new ArrayList<>(out);
    }

    /** True when {@code phrase} appears in {@code text} as whole word(s): "dental" must not match "ent". */
    private static boolean phraseIn(String text, String phrase) {
        return (" " + text + " ").contains(" " + phrase + " ");
    }

    /** True when any word of {@code phrase} starts with {@code prefix} ("card" -> cardiology). */
    private static boolean wordStartsWith(String phrase, String prefix) {
        for (String w : phrase.split("[\\s&,'-]+")) {
            if (w.startsWith(prefix)) return true;
        }
        return false;
    }
}
