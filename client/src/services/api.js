import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api',
});

export const fetchTransliteration = async (transcript) => {
  const response = await API.post('/transcribe', { transcript });
  return response.data;
};