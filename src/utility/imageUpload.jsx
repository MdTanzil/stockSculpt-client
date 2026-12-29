import axios from "axios";

// Uploads go through the StockSculpt server, which holds the image-host
// key — no key ships in the browser bundle. Returns the URL or false.
const imageUpload = async (imageFile) => {
  if (!imageFile) return false;
  try {
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(imageFile);
    });
    const res = await axios.post(
      "https://stock-sculpt-server.vercel.app/api/upload/image",
      { image: base64 },
      { headers: { Authorization: localStorage.getItem("access-token") || "" } }
    );
    return res.data.url || false;
  } catch (error) {
    console.error("Image upload failed:", error.response?.data || error.message);
    return false;
  }
};

export default imageUpload;
