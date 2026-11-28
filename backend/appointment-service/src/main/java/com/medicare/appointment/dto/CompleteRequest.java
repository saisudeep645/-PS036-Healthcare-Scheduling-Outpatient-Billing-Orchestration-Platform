package com.medicare.appointment.dto;

import io.swagger.v3.oas.annotations.media.Schema;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

/** Doctor's consultation outcome: becomes the prescription / medical receipt sent to the patient. */
public record CompleteRequest(@Size(max = 1000) @Schema(example = "Mild hypertension") String diagnosis,
                              @Valid @Size(max = 25) List<MedicineDto> medicines,
                              @Size(max = 500) @Schema(example = "ECG, Lipid profile") String tests,
                              @Size(max = 1000) @Schema(example = "Reduce salt, walk 30 min daily") String advice,
                              @Schema(example = "2026-12-15") LocalDate followUpDate) {

    /** True when the doctor actually wrote something worth issuing a prescription for. */
    public boolean hasContent() {
        boolean meds = medicines != null && medicines.stream().anyMatch(m -> m != null && m.name() != null && !m.name().isBlank());
        return meds || notBlank(diagnosis) || notBlank(advice) || notBlank(tests);
    }

    private static boolean notBlank(String s) {
        return s != null && !s.isBlank();
    }
}
