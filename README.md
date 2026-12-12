# StrukLens

StrukLens is a web-based AI receipt scanner, interactive bill splitter, and daily expense tracker built for the Mini Hackathon at DevFest Surabaya 2026 (Theme: Everyday Problem Solver with AI). Powered by Gemini 2.5 Flash and hosted on Google Cloud Run, it works with zero login or paywall barriers.

Live Demo: `https://<your-cloud-run-url>.a.run.app`

## Problem Statement

Tracking daily expenses manually is tedious and easily skipped, while splitting group meal bills from printed receipts is prone to calculation errors, especially when distributing tax (PB1/PPN) and service charges proportionally across people who ordered items at different prices.

## Solution and Key Features

* **Multimodal Receipt Scanner:** Upload or capture a photo of any cafe, restaurant, or retail receipt (JPG, PNG, WebP). Gemini 2.5 Flash extracts the merchant name, transaction date, currency, line items, categories, tax, service charge, and grand total using strict system instructions and structured JSON output.
* **Instant Demo Mode:** Includes built-in sample receipts (such as Kopi & Kertas and Senopati Bistro) so anyone can test the full workflow immediately without uploading a photo.
* **Interactive Bill Splitter:** Add participants and toggle who shares each item. The app calculates each person's exact share in real time, automatically distributing tax and service charges proportionally based on individual subtotals.
* **Daily Expense Dashboard:** Aggregates saved receipts locally in the browser to display summary KPIs (Total Spent, Total Items, Top Category, Per-Person Average), a category breakdown chart, and a saved receipt log.
* **AI Spending Insights:** Generates a concise, actionable saving tip tailored to the scanned receipt in Bahasa Indonesia or English.

## Tech Stack

* **AI and Prototyping:** Google AI Studio, Gemini 2.5 Flash API (`@google/genai` with Multimodal Vision, System Instructions, and Structured JSON Output)
* **Frontend:** React, TypeScript, Tailwind CSS, Vite
* **Deployment and Hosting:** Google Cloud Run
* **Storage:** Browser LocalStorage (client-side, zero authentication required)

## Running Locally

1. Clone this repository:
   ```bash
   git clone [https://github.com/NavyRed1/struklens-ai.git](https://github.com/NavyRed1/struklens-ai.git)
   cd struklens-ai
Install dependencies:

Bash
npm install
Set your Gemini API key in .env.local:

Code snippet
GEMINI_API_KEY=your_api_key_here
Start the development server:

Bash
npm run dev
Deployment
This application is deployed directly from Google AI Studio to Google Cloud Run for public access without authentication barriers.

Author
Hurian Yahya Tebe - Institut Teknologi Sepuluh Nopember (ITS)


Replace `https://<your-cloud-run-url>.a.run.app` in the README once your Cloud Run deployment
