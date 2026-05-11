<<<<<<< HEAD
# weather-app
A clean, responsive Weather App built with HTML, CSS, and JavaScript. It includes city search, current location weather, °C/°F toggle, favorites, recent searches, hourly forecast, 5-day forecast, and a modern mobile-friendly UI.
=======
# Weatherly — Responsive Weather App

A clean, responsive and interactive weather forecast app built with **HTML, CSS and JavaScript**. It includes city search, current-location weather, unit switching, saved cities, hourly forecast, 5-day forecast, loading states, error handling and a modern mobile-friendly UI.

## Features

- Search weather by city
- Use current location with browser geolocation
- Current weather with humidity, wind, visibility, pressure, sunrise and sunset
- 12-slot hourly forecast
- 5-day forecast
- Celsius / Fahrenheit toggle
- Save favorite cities using localStorage
- Light / dark theme toggle
- Dynamic background based on weather condition
- Mobile-first responsive design
- Clean separate files for HTML, CSS and JavaScript

## Folder Structure

```text
weatherly/
├── index.html
├── README.md
├── .env
├── .env.example
├── .gitignore
└── src/
    ├── css/
    │   └── styles.css
    └── js/
        ├── app.js
        └── config.js
```

## How to Run Locally

Open `index.html` in your browser, or run a local static server:

```bash
npx serve .
```

## API Key Setup

This project uses the OpenWeather API.

1. Create a free API key from OpenWeather.
2. Open this file:

```text
src/js/config.js
```

3. Replace this value:

```js
OPENWEATHER_API_KEY: "YOUR_OPENWEATHER_API_KEY"
```

with your actual API key.

> Note: In frontend-only projects, API keys can be visible in browser source code. For public GitHub projects, use a restricted API key where possible.

## Environment Files

The ZIP includes both `.env` and `.env.example` with placeholder values:

```env
OPENWEATHER_API_KEY=YOUR_OPENWEATHER_API_KEY
```

For this frontend-only GitHub Pages version, live weather works through `src/js/config.js`, so replace the same placeholder there too. Never upload your real private API key to a public repository.

## Deploy on GitHub Pages

1. Create a new GitHub repository.
2. Upload all files from this project.
3. Go to **Settings → Pages**.
4. Select **Deploy from branch**.
5. Choose `main` branch and `/root` folder.
6. Save and open the generated GitHub Pages link.

## Tech Stack

- HTML5
- CSS3
- JavaScript ES6+
- OpenWeather API
- Browser Geolocation API
- localStorage

## Project Description

A modern responsive weather app with city search, current location forecast, °C/°F toggle, saved cities, hourly and 5-day forecast, dynamic backgrounds, and a clean mobile-friendly UI.
>>>>>>> 607f505 (initial commit)
