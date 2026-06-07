package com.email.writer;



import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.util.Map;

@Service // Tells Spring Boot that this class handles the business logic
public class EmailGeneratorService {

    // WebClient is used to make the actual HTTP call to the external Gemini API
    private final WebClient webClient;

    // Pulls the Gemini API URL from your application.properties file
    @Value("${gemini.api.url}")
    private String geminiApiUrl;

    // Pulls your secret Gemini API Key from your application.properties file
    @Value("${gemini.api.key}")
    private String geminiApiKey;

    // Constructor: Spring automatically injects the Builder to create our WebClient instance
    public EmailGeneratorService(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder.build();
    }

    // Main method called by your Controller to generate the email response
    public String generateEmailReply(EmailRequest emailRequest) {
        // Step 1: Combine the tone and original email into a single string instructions
        String prompt = buildPrompt(emailRequest);

        // Step 2: Structure the data into the nested Map structure that Gemini's API expects
        // This mirrors the JSON structure: { "contents": [ { "parts": [ { "text": "..." } ] } ] }
        Map<String, Object> requestBody = Map.of(
                "contents", new Object[] {
                        Map.of("parts", new Object[]{
                                Map.of("text", prompt)
                        })
                }
        );

        // Step 3: Send a POST request to Gemini and wait (.block()) for the response back
        String response = webClient.post()
                // REQUIRED FIX: Added "?key=" so the API key is attached properly as a query parameter
                .uri(geminiApiUrl + "?key=" + geminiApiKey)
                .header("Content-Type","application/json")
                .bodyValue(requestBody)
                .retrieve()
                .bodyToMono(String.class)
                .block(); // Pauses execution here until Gemini responds with the raw JSON string

        // Step 4: Extract just the generated text out of the complex JSON response and return it
        return extractResponseContent(response);
    }

    // Helper method to parse the raw JSON string received from Gemini
    private String extractResponseContent(String response) {
        try {
            // ObjectMapper reads and navigates through JSON data structures
            ObjectMapper mapper = new ObjectMapper();
            JsonNode rootNode = mapper.readTree(response);

            // Drills deep down into the specific JSON paths: candidates -> content -> parts -> text
            return rootNode.path("candidates")
                    .get(0)
                    .path("content")
                    .path("parts")
                    .get(0)
                    .path("text")
                    .asText(); // Converts the final text piece into a clean Java String
        } catch (Exception e) {
            // If the JSON structure is unexpected or empty, safely catch the error instead of crashing
            return "Error processing request: " + e.getMessage();
        }
    }

    // Helper method to format our instructions clearly for the AI model
    private String buildPrompt(EmailRequest emailRequest) {
        StringBuilder prompt = new StringBuilder();

        // Base instruction for the AI (Fixed a tiny typo here from 'hte' to 'the')
        prompt.append("Generate a professional email reply for the following email content. Please don't generate a subject line. ");

        // If the user picked a specific tone (like 'witty' or 'formal'), inject it into the instructions
        if (emailRequest.getTone() != null && !emailRequest.getTone().isEmpty()) {
            prompt.append("Use a ").append(emailRequest.getTone()).append(" tone. ");
        }

        // Append the actual email text the user received
        prompt.append("\nOriginal email: \n").append(emailRequest.getEmailContent());

        return prompt.toString();
    }
}