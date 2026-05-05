import { useEffect, useRef, useState } from "react"
import {
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native"

import { useRouter } from "expo-router"
import { onChildAdded, onValue, ref, set } from "firebase/database"
import { db } from "../../constants/firebase"

import * as Notifications from "expo-notifications"

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
})

export default function HomeScreen() {

  const router = useRouter()
  const lastAlertId = useRef<string | null>(null)

  const [status, setStatus] = useState("Stopped")
  const [mode, setMode] = useState("Manual")
  const [battery, setBattery] = useState(0)
  const [emergency, setEmergency] = useState(false)
  const [recentAlerts, setRecentAlerts] = useState<any[]>([])


  const getStatusStyle = () => {
    if (
      status === "Moving" ||
      status === "Backward" ||
      status === "Left" ||
      status === "Right"
    ) {
      return styles.green
    }
    return styles.red
  }

  /*NOTIFICATIONS SETUP */
  useEffect(() => {

    Notifications.requestPermissionsAsync()

    if (Platform.OS === "android") {
      Notifications.setNotificationChannelAsync("alerts", {
        name: "Alerts",
        importance: Notifications.AndroidImportance.MAX,
      })
    }

  }, [])

  /*FIREBASE LISTENERS */
  useEffect(() => {

    onValue(ref(db, "wheelchair/status"), s => setStatus(s.val() || "Stopped"))
    onValue(ref(db, "wheelchair/mode"), s => setMode(s.val() || "Manual"))
    onValue(ref(db, "wheelchair/battery"), s => setBattery(s.val() || 0))
    onValue(ref(db, "wheelchair/emergency"), s => setEmergency(s.val() || false))

    const alertsRef = ref(db, "wheelchair/alerts")

    onChildAdded(alertsRef, (snap) => {
      const data = snap.val()
      if (!data) return

      const newAlert = {
        id: snap.key,
        ...data
      }

      setRecentAlerts(prev => [newAlert, ...prev].slice(0, 3))

      if (lastAlertId.current === null) {
        lastAlertId.current = newAlert.id
        return
      }

      if (newAlert.id !== lastAlertId.current) {
        lastAlertId.current = newAlert.id

        Notifications.scheduleNotificationAsync({
          content: {
            title: "🚨 Wheelchair Alert",
            body: newAlert.message,
          },
          trigger: null
        })
      }
    })

  }, [])

  /* COMMANDS */
  const emergencyStop = async () => {
    await set(ref(db, "wheelchair/control"), { command: "STOP" })
  }

  const restartSystem = async () => {
    await set(ref(db, "wheelchair/control"), { command: "START" })
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>

        {/* HEADER */}
        <View style={styles.headerRow}>
          <Text style={styles.header}>Dashboard</Text>

          <TouchableOpacity onPress={() => router.push("/alerts")}>
            <Text style={styles.historyBtn}>Alerts</Text>
          </TouchableOpacity>
        </View>

        {/* CARDS */}
        <View style={styles.card}>
          <Text style={styles.title}>Status</Text>
          <Text style={getStatusStyle()}>
            ● {status}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Mode</Text>
          <Text>🎮 {mode}</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Emergency</Text>
          <Text style={emergency ? styles.red : styles.green}>
            {emergency ? "🚨 ACTIVE" : "✔ Safe"}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>Battery</Text>
          <Text>🔋 {battery}%</Text>
        </View>

        {/* BUTTONS */}
        <TouchableOpacity style={styles.redBtn} onPress={emergencyStop}>
          <Text style={styles.btnText}>Emergency Stop</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.greenBtn} onPress={restartSystem}>
          <Text style={styles.btnText}>Restart</Text>
        </TouchableOpacity>

        {/* RECENT ALERTS */}
        <View style={styles.alertHeader}>
          <Text style={styles.title}>Recent Alerts</Text>

          <TouchableOpacity onPress={() => setRecentAlerts([])}>
            <Text style={styles.clearBtn}>Clear</Text>
          </TouchableOpacity>
        </View>

        {recentAlerts.length === 0 ? (
          <Text style={styles.empty}>No recent alerts</Text>
        ) : (
          recentAlerts.map(item => (
            <View key={item.id} style={styles.alertItem}>
              <Text style={styles.alertText}>{item.message}</Text>
              <Text style={styles.time}>{String(item.time || "")}</Text>
            </View>
          ))
        )}

      </ScrollView>
    </SafeAreaView>
  )
}

/* STYLES */
const styles = StyleSheet.create({

  safeArea: {
    flex: 1,
    backgroundColor: "#f5f6fa"
  },

  container: {
    padding: 15,
    paddingBottom: 30
  },

  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10
  },

  header: {
    fontSize: 24,
    fontWeight: "bold"
  },

  historyBtn: {
    color: "#007bff",
    fontWeight: "bold"
  },

  card: {
    backgroundColor: "#fff",
    padding: 15,
    borderRadius: 12,
    marginVertical: 6,
    elevation: 2
  },

  title: {
    fontWeight: "bold",
    marginBottom: 6
  },

  green: { color: "green", fontWeight: "bold" },
  red: { color: "red", fontWeight: "bold" },

  redBtn: {
    backgroundColor: "#e53935",
    padding: 15,
    borderRadius: 10,
    marginTop: 10
  },

  greenBtn: {
    backgroundColor: "#2e7d32",
    padding: 15,
    borderRadius: 10,
    marginTop: 10
  },

  btnText: {
    color: "#fff",
    textAlign: "center",
    fontWeight: "bold"
  },

  alertHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 20
  },

  alertItem: {
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 10,
    marginTop: 8
  },

  alertText: { fontWeight: "bold" },

  time: { fontSize: 12, color: "gray" },

  clearBtn: {
    color: "orange",
    fontWeight: "bold"
  },

  empty: {
    textAlign: "center",
    marginTop: 15,
    color: "gray"
  }

})