
import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useRoute } from "@react-navigation/native";
import axios from "../../utils/axiosInstance";
import RazorpayButton from "../../components/RazorpayButton"; // ✅ must be a native Razorpay integration
import OrderBill from "./OrderBill"; // ✅ make sure your OrderBill is RN-friendly
import * as Print from "expo-print"; // for PDF
import * as Sharing from "expo-sharing"; // for sharing

export default function OrderDetails() {
  const route = useRoute();
  const { orderId } = route.params; // ✅ coming from navigation
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const invoiceRef = useRef(); // will pass to OrderBill

  useEffect(() => {
    const fetchSummary = async () => {
      try {
        const res = await axios.get(`/orders/${orderId}/bill`);
        setSummary(res.data);
      } catch (err) {
        console.error(err);
        setError("Failed to load order summary.");
      } finally {
        setLoading(false);
      }
    };
    fetchSummary();
  }, [orderId]);

  const downloadPDF = async () => {
    try {
      if (!invoiceRef.current) {
        Alert.alert("Error", "Invoice not ready to download.");
        return;
      }

      // Generate HTML from your invoice component
      const htmlContent = invoiceRef.current.generateHTML(); 
      // 👉 You’ll need to implement generateHTML() inside OrderBill (convert summary into HTML string).

      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      await Sharing.shareAsync(uri, {
        mimeType: "application/pdf",
        dialogTitle: "Share Invoice PDF",
        UTI: "com.adobe.pdf",
      });
    } catch (err) {
      console.error("PDF Error:", err);
      Alert.alert("Error", "Failed to generate PDF.");
    }
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#2563EB" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.title}>Order Details</Text>

      {summary && (
        <>
          <OrderBill summary={summary} refProp={invoiceRef} />

          {/* Razorpay Payment Button */}
         {summary.status?.toUpperCase().trim() !== "PAID" &&
  summary.invoiceNumber &&
  summary.finalAmount > 0 &&
  summary.orderStatus?.toUpperCase().trim() === "DELIVERED" && (
    <View style={styles.centered}>
      <RazorpayButton
        billId={summary.invoiceNumber}
        finalPrice={summary.finalAmount}
        orderId={orderId}
      />
    </View>
  )}


         {summary.status?.toUpperCase().trim() === "PAID" && (
  <Text style={styles.paidText}>✅ Payment already completed.</Text>
)}

          {/* Download PDF Button */}
          <TouchableOpacity style={styles.pdfBtn} onPress={downloadPDF}>
            <Text style={styles.btnText}>Download Invoice PDF</Text>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16 },
  centered: { justifyContent: "center", alignItems: "center", marginTop: 20 },
  loadingText: { marginTop: 10, fontSize: 16, color: "#2563EB" },
  error: { color: "red", fontSize: 16, fontWeight: "bold" },
  title: {
    fontSize: 22,
    fontWeight: "bold",
    color: "#2563EB",
    textAlign: "center",
    marginBottom: 20,
  },
  paidText: {
    textAlign: "center",
    marginTop: 16,
    fontSize: 16,
    fontWeight: "600",
    color: "green",
  },
  pdfBtn: {
    backgroundColor: "#2563EB",
    padding: 12,
    borderRadius: 8,
    marginTop: 20,
  },
  btnText: { color: "#fff", fontWeight: "600", textAlign: "center" },
});
