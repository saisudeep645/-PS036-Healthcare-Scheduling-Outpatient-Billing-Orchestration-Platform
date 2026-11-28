package com.medicare.appointment.dto;

public record SendResult(boolean emailed, String to, String message) {}
