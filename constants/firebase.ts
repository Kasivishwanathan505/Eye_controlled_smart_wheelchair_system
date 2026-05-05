import { initializeApp } from "firebase/app"
import { getDatabase } from "firebase/database"

const firebaseConfig = {
  apiKey: "AIzaSyCwyTXzmib5VOsgDBERvgMi2MliR54KZYo",
  databaseURL: "https://wheelchair-system-d641f-default-rtdb.asia-southeast1.firebasedatabase.app/",
}

const app = initializeApp(firebaseConfig)

export const db = getDatabase(app)