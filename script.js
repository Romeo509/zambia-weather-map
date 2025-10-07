const API_KEY = "26ca4d17ab7073188de43040d3cbaf93";

// Initialize map when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    // Add a small delay to ensure CSS animations trigger properly
    setTimeout(() => {
        document.body.style.animation = 'fadeIn 0.8s ease-out forwards';
    }, 100);
    
    // Initialize map centered on Zambia
    const map = L.map('map').setView([-13.1339, 27.8493], 7);
    
    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(map);

    // Add Zambia boundary (approximate)
    const zambiaBounds = [
        [-18.5, 21.5],  // Southwest
        [-8.5, 34.5]    // Northeast
    ];
    
    // Restrict map to Zambia region
    map.setMaxBounds(zambiaBounds);
    
    let currentMarker = null;

    // Map click event
    map.on('click', function(e) {
        const lat = e.latlng.lat;
        const lon = e.latlng.lng;
        
        // Add/update marker
        if (currentMarker) {
            map.removeLayer(currentMarker);
        }
        currentMarker = L.marker([lat, lon]).addTo(map);
        
        // Get weather for clicked location
        getWeatherData(lat, lon, `Latitude: ${lat.toFixed(4)}, Longitude: ${lon.toFixed(4)}`);
    });

    // Add markers for all 10 provincial capitals of Zambia
    const provincialCapitals = [
        { name: 'Lusaka', province: 'Lusaka', lat: -15.4167, lon: 28.2833 },
        { name: 'Ndola', province: 'Copperbelt', lat: -12.9587, lon: 28.6367 },
        { name: 'Kitwe', province: 'Copperbelt', lat: -12.8024, lon: 28.2136 },
        { name: 'Kabwe', province: 'Central', lat: -14.4469, lon: 28.4469 },
        { name: 'Chingola', province: 'Copperbelt', lat: -12.5288, lon: 27.8836 },
        { name: 'Livingstone', province: 'Southern', lat: -17.8419, lon: 25.8582 },
        { name: 'Luanshya', province: 'Copperbelt', lat: -13.1367, lon: 28.4167 },
        { name: 'Mansa', province: 'Luapula', lat: -11.1997, lon: 28.8922 },
        { name: 'Mbala', province: 'Northern', lat: -8.8403, lon: 31.3675 },
        { name: 'Kasama', province: 'Northern', lat: -10.2129, lon: 31.1809 }
    ];

    provincialCapitals.forEach(city => {
        L.marker([city.lat, city.lon])
            .addTo(map)
            .bindPopup(`<b>${city.name}</b><br>${city.province} Province<br>Click for weather`)
            .on('click', function() {
                getWeatherData(city.lat, city.lon, `${city.name}, ${city.province} Province`);
            });
    });
});

// Toggle custom coordinates form
function toggleCustomCoords() {
    const form = document.getElementById('customCoordsForm');
    form.style.display = form.style.display === 'none' ? 'block' : 'none';
}

// Get weather for custom coordinates
function getWeatherForCustomCoords() {
    const lat = document.getElementById('latitude').value;
    const lon = document.getElementById('longitude').value;
    const locationName = `Custom Location (${lat}, ${lon})`;
    
    if (!lat || !lon) {
        showError('Please enter both latitude and longitude values.');
        return;
    }
    
    // Validate latitude and longitude ranges
    if (lat < -90 || lat > 90) {
        showError('Latitude must be between -90 and 90.');
        return;
    }
    
    if (lon < -180 || lon > 180) {
        showError('Longitude must be between -180 and 180.');
        return;
    }
    
    getWeatherData(lat, lon, locationName);
}

async function getLocationFromIP() {
    showLoading();
    
    try {
        const response = await fetch('http://ip-api.com/json/');
        const data = await response.json();
        
        if (data.status === 'success') {
            const locationName = `${data.city}, ${data.regionName}, ${data.country}`;
            await getWeatherData(data.lat, data.lon, locationName);
            
            // Update map view and add marker
            const map = L.map.prototype._loaded ? L.map.prototype : window.mapInstance;
            if (map) {
                map.setView([data.lat, data.lon], 10);
                if (window.currentMarker) {
                    map.removeLayer(window.currentMarker);
                }
                window.currentMarker = L.marker([data.lat, data.lon]).addTo(map);
            }
        } else {
            throw new Error('Failed to get location from IP');
        }
    } catch (error) {
        showError('Failed to get your location. Please try clicking on the map instead.');
    }
}

async function getWeatherData(lat, lon, locationName) {
    showLoading();
    
    try {
        // Get current weather
        const currentWeatherUrl = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
        const currentResponse = await fetch(currentWeatherUrl);
        
        if (!currentResponse.ok) {
            throw new Error(`Current weather API error: ${currentResponse.status}`);
        }
        
        const currentData = await currentResponse.json();
        
        // Get 5-day forecast
        const forecastUrl = `https://api.openweathermap.org/data/2.5/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric`;
        const forecastResponse = await fetch(forecastUrl);
        
        if (!forecastResponse.ok) {
            throw new Error(`Forecast API error: ${forecastResponse.status}`);
        }
        
        const forecastData = await forecastResponse.json();
        
        displayWeatherData(currentData, forecastData, locationName);
        hideLoading();
    } catch (error) {
        showError('Failed to fetch weather data. Please check your API key and try again. Error: ' + error.message);
    }
}

function displayWeatherData(currentData, forecastData, locationName) {
    // Display location info
    document.getElementById('locationInfo').innerHTML = `
        <div class="location-info">
            <h3>📍 ${locationName}</h3>
            <p><strong>Country:</strong> ${currentData.sys.country}</p>
            <p><strong>Coordinates:</strong> ${currentData.coord.lat.toFixed(4)}, ${currentData.coord.lon.toFixed(4)}</p>
        </div>
    `;

    // Display current weather
    const current = currentData.main;
    const weather = currentData.weather[0];
    const wind = currentData.wind;
    const sys = currentData.sys;
    
    const sunrise = new Date(sys.sunrise * 1000).toLocaleTimeString();
    const sunset = new Date(sys.sunset * 1000).toLocaleTimeString();
    
    document.getElementById('currentWeather').innerHTML = `
        <div class="current-weather">
            <h2>Current Weather</h2>
            <div class="temperature">${Math.round(current.temp)}°C</div>
            <p><strong>Feels like</strong> ${Math.round(current.feels_like)}°C</p>
            <p><strong>Condition:</strong> ${weather.description}</p>
            
            <div class="weather-details">
                <div class="detail-item">
                    <div>💨 Wind</div>
                    <div>${wind.speed} m/s</div>
                </div>
                <div class="detail-item">
                    <div>💧 Humidity</div>
                    <div>${current.humidity}%</div>
                </div>
                <div class="detail-item">
                    <div>🌅 Sunrise</div>
                    <div>${sunrise}</div>
                </div>
                <div class="detail-item">
                    <div>🌇 Sunset</div>
                    <div>${sunset}</div>
                </div>
                <div class="detail-item">
                    <div>👁️ Visibility</div>
                    <div>${currentData.visibility / 1000} km</div>
                </div>
                <div class="detail-item">
                    <div>🌡️ Pressure</div>
                    <div>${current.pressure} hPa</div>
                </div>
            </div>
        </div>
    `;

    // Display 5-day forecast - group by day and take one forecast per day
    const dailyForecasts = {};
    
    forecastData.list.forEach(item => {
        const date = new Date(item.dt * 1000);
        const dateKey = date.toDateString();
        
        if (!dailyForecasts[dateKey]) {
            dailyForecasts[dateKey] = item;
        }
    });
    
    const forecastDays = Object.values(dailyForecasts).slice(0, 5);
    
    const forecastHtml = forecastDays.map(day => {
        const date = new Date(day.dt * 1000);
        const dayName = date.toLocaleDateString('en-US', { weekday: 'long' });
        const dateString = date.toLocaleDateString();
        
        return `
            <div class="forecast-item">
                <div class="forecast-date"><strong>${dayName}</strong></div>
                <div><strong>${dateString}</strong></div>
                <div class="forecast-icon">
                    ${getWeatherEmoji(day.weather[0].main)}
                </div>
                <div class="forecast-temp">
                    ${Math.round(day.main.temp)}°C
                </div>
                <div style="margin-top: 10px;">
                    <small><strong>${day.weather[0].description}</strong></small>
                </div>
                <div style="margin-top: 5px;">
                    <small><i class="fas fa-tint" style="color: #0d47a1;"></i> <strong>Humidity:</strong> ${day.main.humidity}%</small>
                </div>
                <div style="margin-top: 5px;">
                    <small><i class="fas fa-wind" style="color: #0d47a1;"></i> <strong>Wind:</strong> ${day.wind.speed} m/s</small>
                </div>
            </div>
        `;
    }).join('');

    document.getElementById('forecast').innerHTML = forecastHtml;
    document.getElementById('forecastContainer').style.display = 'block';
}

function getWeatherEmoji(weather) {
    const iconMap = {
        'Clear': '<i class="fas fa-sun" style="color: #FFD700;"></i>',
        'Clouds': '<i class="fas fa-cloud" style="color: #B0C4DE;"></i>',
        'Rain': '<i class="fas fa-cloud-rain" style="color: #4682B4;"></i>',
        'Drizzle': '<i class="fas fa-cloud-sun-rain" style="color: #87CEEB;"></i>',
        'Thunderstorm': '<i class="fas fa-bolt" style="color: #FFD700;"></i>',
        'Snow': '<i class="fas fa-snowflake" style="color: #87CEEB;"></i>',
        'Mist': '<i class="fas fa-smog" style="color: #C0C0C0;"></i>',
        'Fog': '<i class="fas fa-smog" style="color: #C0C0C0;"></i>',
        'Haze': '<i class="fas fa-smog" style="color: #C0C0C0;"></i>'
    };
    return iconMap[weather] || '<i class="fas fa-cloud-sun" style="color: #FFD700;"></i>';
}

function showLoading() {
    document.getElementById('loading').style.display = 'block';
    document.getElementById('error').style.display = 'none';
    document.getElementById('currentWeather').innerHTML = '';
    document.getElementById('locationInfo').innerHTML = '';
    document.getElementById('forecastContainer').style.display = 'none';
}

function hideLoading() {
    document.getElementById('loading').style.display = 'none';
}

function showError(message) {
    document.getElementById('error').innerHTML = message;
    document.getElementById('error').style.display = 'block';
    document.getElementById('loading').style.display = 'none';
}

function clearWeather() {
    document.getElementById('currentWeather').innerHTML = '';
    document.getElementById('locationInfo').innerHTML = '';
    document.getElementById('forecastContainer').style.display = 'none';
    document.getElementById('error').style.display = 'none';
    document.getElementById('loading').style.display = 'none';
    
    // Clear map marker if it exists
    const mapElements = document.querySelectorAll('#map');
    if (mapElements.length > 0 && window.currentMarker) {
        try {
            window.currentMarker.remove();
            window.currentMarker = null;
        } catch (e) {
            console.log("Could not remove marker");
        }
    }
    
    // Clear custom coordinates form
    document.getElementById('latitude').value = '';
    document.getElementById('longitude').value = '';
}