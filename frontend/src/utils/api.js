const API_BASE_URL = 'http://localhost:5001/api';

export async function apiRequest(
  endpoint,
  method = 'GET',
  body = null
) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = {
    method,
    headers,
  };

  if (body) {
    config.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
  
  let json;
  try {
    json = await response.json();
  } catch (e) {
    json = {};
  }

  if (!response.ok) {
    const errorMsg = json.message || 'An error occurred during the request.';
    throw new Error(errorMsg);
  }

  return json;
}
