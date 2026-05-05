import { useEffect, useState, useRef } from "react"
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  SafeAreaView
} from "react-native"

import { useRouter } from "expo-router"
import { ref, onChildAdded, remove, off } from "firebase/database"
import { db } from "../../constants/firebase"

export default function AlertsScreen() {

  const router = useRouter()
  const [alerts, setAlerts] = useState<any[]>([])
  const initialized = useRef(false)

  useEffect(() => {

    const alertsRef = ref(db, "wheelchair/alerts")

    const listener = onChildAdded(alertsRef, (snap) => {
      const data = snap.val()
      if (!data) return

      const newAlert = {
        id: snap.key,
        ...data
      }

      setAlerts(prev => {
        const exists = prev.find(a => a.id === newAlert.id)
        if (exists) return prev

        const updated = [newAlert, ...prev]

        // SORT BY TIME
        return updated.sort((a, b) => {
          const timeA = new Date(`1970-01-01 ${a.time}`).getTime() || 0
          const timeB = new Date(`1970-01-01 ${b.time}`).getTime() || 0
          return timeB - timeA
        })
      })
    })

    return () => off(alertsRef, "child_added", listener)

  }, [])

  const deleteAlert = (id: string) => {
    Alert.alert("Delete Alert", "Delete this alert?", [
      { text: "Cancel" },
      {
        text: "Delete",
        onPress: async () => {
          await remove(ref(db, `wheelchair/alerts/${id}`))
          setAlerts(prev => prev.filter(a => a.id !== id))
        }
      }
    ])
  }

  const deleteAllAlerts = () => {
    Alert.alert("Delete All", "Remove all alerts?", [
      { text: "Cancel" },
      {
        text: "Delete",
        onPress: async () => {
          await remove(ref(db, "wheelchair/alerts"))
          setAlerts([])
        }
      }
    ])
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>

        <View style={styles.headerRow}>

          <View style={styles.leftHeader}>
            <TouchableOpacity onPress={() => router.back()}>
              <Text style={styles.backBtn}>←</Text>
            </TouchableOpacity>

            <Text style={styles.header}>Alert History</Text>
          </View>

          <TouchableOpacity onPress={deleteAllAlerts}>
            <Text style={styles.deleteAll}>Delete All</Text>
          </TouchableOpacity>

        </View>

        <View style={styles.tableHeader}>
          <Text style={styles.headerText}>Message</Text>
          <Text style={styles.headerTime}>Time</Text>
        </View>

        {alerts.length === 0 ? (
          <Text style={styles.empty}>No alerts found</Text>
        ) : (
          alerts.map(item => (
            <TouchableOpacity
              key={item.id}
              onLongPress={() => deleteAlert(item.id)}
              style={styles.row}
            >
              <Text style={styles.message}>{item.message}</Text>
              <Text style={styles.time}>{item.time}</Text>
            </TouchableOpacity>
          ))
        )}

      </ScrollView>
    </SafeAreaView>
  )
}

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

  leftHeader: {
    flexDirection: "row",
    alignItems: "center"
  },

  backBtn: {
    fontSize: 20,
    marginRight: 10
  },

  header: {
    fontSize: 22,
    fontWeight: "bold"
  },

  deleteAll: {
    color: "red",
    fontWeight: "bold"
  },

  tableHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 10,
    backgroundColor: "#ddd",
    borderRadius: 8,
    marginTop: 10
  },

  headerText: {
    flex: 1,
    fontWeight: "bold"
  },

  headerTime: {
    width: 100,
    textAlign: "right",
    fontWeight: "bold",
    alignSelf: "center"
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    backgroundColor: "#fff",
    marginTop: 8,
    borderRadius: 10
  },

  message: {
    flex: 1,
    fontWeight: "bold"
  },

  time: {
    width: 100,
    fontSize: 13,
    color: "gray",
    textAlign: "right"
  },

  empty: {
    textAlign: "center",
    marginTop: 20,
    color: "gray"
  }

})