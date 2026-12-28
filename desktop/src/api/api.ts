import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:8000",
  timeout: 5000,
  headers: {
    "X-Custom-Header": "foobar",
    Authorization:`Bearer`,
  }
})

export default{api}
