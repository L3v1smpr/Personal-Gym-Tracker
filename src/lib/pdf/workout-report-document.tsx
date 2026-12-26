import React from "react";
import {
  Document,
  Font,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type { WorkoutReportData } from "@/lib/pdf/types";
import { kgToUnit } from "@/lib/training/metrics";
import { formatElapsedMinutes, formatNumberEs } from "@/lib/utils";

// Evitar cortes artificiales de palabras en español dentro de tablas
Font.registerHyphenationCallback((word) => [word]);

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 9,
    color: "#111827",
    backgroundColor: "#FFFFFF",
    paddingTop: 28,
    paddingBottom: 38,
    paddingHorizontal: 30,
  },
  hero: {
    backgroundColor: "#0C0E12",
    borderRadius: 8,
    padding: 16,
    marginBottom: 14,
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  brandLabel: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#C6F135",
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  heroTitle: {
    fontSize: 18,
    fontFamily: "Helvetica-Bold",
    color: "#F3F5F8",
  },
  heroMeta: {
    fontSize: 8,
    color: "#CBD5E1",
    textAlign: "right",
    lineHeight: 1.4,
  },
  heroFooter: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: "rgba(255,255,255,0.14)",
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 8,
    color: "#94A3B8",
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Helvetica-Bold",
    color: "#0C0E12",
    marginTop: 12,
    marginBottom: 6,
    paddingBottom: 3,
    borderBottomWidth: 1.5,
    borderBottomColor: "#0C0E12",
  },
  kpiGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    marginBottom: 10,
  },
  kpiCard: {
    width: "32%",
    backgroundColor: "#F4F6F9",
    borderRadius: 6,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    padding: 8,
  },
  kpiLabel: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: "#64748B",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  kpiValue: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    color: "#0C0E12",
    marginTop: 3,
  },
  kpiSub: {
    fontSize: 7,
    color: "#64748B",
    marginTop: 2,
  },
  distRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 4,
    gap: 6,
  },
  distLabel: {
    width: 115,
    fontSize: 8,
    color: "#334155",
  },
  distTrack: {
    flex: 1,
    height: 7,
    backgroundColor: "#E2E8F0",
    borderRadius: 4,
    overflow: "hidden",
  },
  distFill: {
    height: 7,
    backgroundColor: "#1E6F0A",
    borderRadius: 4,
  },
  distValue: {
    width: 58,
    fontSize: 8,
    textAlign: "right",
    color: "#334155",
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#EEF2F6",
    borderBottomWidth: 1,
    borderBottomColor: "#CBD5E1",
    paddingVertical: 5,
    paddingHorizontal: 6,
    fontFamily: "Helvetica-Bold",
    fontSize: 7.5,
    color: "#334155",
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 0.5,
    borderBottomColor: "#E2E8F0",
    paddingVertical: 4.5,
    paddingHorizontal: 6,
    fontSize: 8,
    alignItems: "center",
  },
  prBadge: {
    backgroundColor: "#DCFCE7",
    color: "#15803D",
    fontFamily: "Helvetica-Bold",
    fontSize: 7,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 3,
  },
  sessionCard: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 6,
    marginBottom: 10,
    overflow: "hidden",
  },
  sessionHead: {
    backgroundColor: "#F8FAFC",
    borderBottomWidth: 1,
    borderBottomColor: "#E2E8F0",
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  sessionTitle: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#0C0E12",
  },
  sessionMeta: {
    fontSize: 7.5,
    color: "#475569",
    marginTop: 2,
  },
  sessionBody: {
    padding: 8,
  },
  sessionNotes: {
    backgroundColor: "#F8FAFC",
    borderLeftWidth: 2,
    borderLeftColor: "#1E6F0A",
    paddingHorizontal: 7,
    paddingVertical: 4,
    marginBottom: 6,
    fontSize: 7.5,
    color: "#334155",
  },
  exTitleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 5,
    marginBottom: 2,
  },
  exName: {
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
    color: "#0F172A",
  },
  exMeta: {
    fontSize: 7,
    color: "#64748B",
  },
  footer: {
    position: "absolute",
    bottom: 16,
    left: 30,
    right: 30,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 0.5,
    borderTopColor: "#CBD5E1",
    paddingTop: 5,
    fontSize: 7.5,
    color: "#64748B",
  },
  emptyBox: {
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderStyle: "dashed",
    borderRadius: 6,
    padding: 14,
    textAlign: "center",
    fontSize: 9,
    color: "#64748B",
  },
});

export function WorkoutReportDocument({ data }: { data: WorkoutReportData }) {
  const volumeDisplay = Math.round(kgToUnit(data.summary.totalVolumeKg, data.unit));
  const avgRirText =
    data.summary.avgRir !== null ? formatNumberEs(data.summary.avgRir, 1) : "—";

  return (
    <Document
      title={`Reporte de Entrenamiento ${data.startDate} a ${data.endDate}`}
      author="FuerzaLog"
      language="es"
    >
      <Page size="A4" style={styles.page}>
        {/* 1. Encabezado editorial */}
        <View style={styles.hero}>
          <View style={styles.heroTop}>
            <View>
              <Text style={styles.brandLabel}>FUERZALOG · REPORTE DE PROGRESO</Text>
              <Text style={styles.heroTitle}>Informe de Entrenamiento</Text>
            </View>
            <View>
              <Text style={styles.heroMeta}>Atleta: {data.athleteName}</Text>
              <Text style={styles.heroMeta}>
                Rango: {data.startDate} al {data.endDate}
              </Text>
              <Text style={styles.heroMeta}>Emitido: {data.issuedAtLabel}</Text>
            </View>
          </View>
          <View style={styles.heroFooter}>
            <Text>{data.filtersSummary}</Text>
            <Text>Unidad: {data.unit.toUpperCase()}</Text>
          </View>
        </View>

        {/* 2. Resumen Ejecutivo */}
        <Text style={styles.sectionTitle}>1. Resumen Ejecutivo</Text>
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Sesiones</Text>
            <Text style={styles.kpiValue}>{data.summary.totalSessions}</Text>
            <Text style={styles.kpiSub}>Completadas</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Tiempo entrenado</Text>
            <Text style={styles.kpiValue}>
              {formatElapsedMinutes(data.summary.totalMinutes)}
            </Text>
            <Text style={styles.kpiSub}>Acumulado</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Volumen total</Text>
            <Text style={styles.kpiValue}>
              {formatNumberEs(volumeDisplay)} {data.unit}
            </Text>
            <Text style={styles.kpiSub}>Incluye peso corporal/lastre</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Series efectivas</Text>
            <Text style={styles.kpiValue}>{data.summary.effectiveSets}</Text>
            <Text style={styles.kpiSub}>Sin calentamiento</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>RIR promedio</Text>
            <Text style={styles.kpiValue}>{avgRirText}</Text>
            <Text style={styles.kpiSub}>Intensidad media</Text>
          </View>
          <View style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>Sensación predominante</Text>
            <Text style={styles.kpiValue}>{data.summary.topFeelingLabel}</Text>
            <Text style={styles.kpiSub}>
              Energía {data.summary.avgEnergy ?? "—"}/5 · Fatiga{" "}
              {data.summary.avgFatigue ?? "—"}/5
            </Text>
          </View>
        </View>

        {data.summary.modalityDistribution.length > 0 ? (
          <View style={{ marginBottom: 8 }}>
            <Text
              style={{
                fontSize: 8.5,
                fontFamily: "Helvetica-Bold",
                marginBottom: 4,
                color: "#334155",
              }}
            >
              Distribución por modalidad (series efectivas)
            </Text>
            {data.summary.modalityDistribution.map((row) => (
              <View key={row.modality} style={styles.distRow}>
                <Text style={styles.distLabel}>{row.label}</Text>
                <View style={styles.distTrack}>
                  <View
                    style={[
                      styles.distFill,
                      { width: `${Math.max(3, row.percentage)}%` },
                    ]}
                  />
                </View>
                <Text style={styles.distValue}>
                  {row.sets} ({row.percentage}%)
                </Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* 3. Hitos y Récords del Período */}
        <Text style={styles.sectionTitle}>2. Hitos y Récords del Período</Text>
        {data.milestones.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text>No se registraron marcas de fuerza en el rango seleccionado.</Text>
          </View>
        ) : (
          <View style={{ marginBottom: 8 }}>
            <View style={styles.tableHeader}>
              <Text style={{ width: "36%" }}>Ejercicio</Text>
              <Text style={{ width: "16%" }}>Músculo</Text>
              <Text style={{ width: "18%", textAlign: "right" }}>1RM previo</Text>
              <Text style={{ width: "22%", textAlign: "right" }}>Mejor del período</Text>
              <Text style={{ width: "8%", textAlign: "right" }}>Hito</Text>
            </View>
            {data.milestones.map((m, idx) => (
              <View key={`${m.exerciseName}-${idx}`} style={styles.tableRow} wrap={false}>
                <Text style={{ width: "36%", fontFamily: "Helvetica-Bold" }}>
                  {m.exerciseName}
                </Text>
                <Text style={{ width: "16%", color: "#475569" }}>{m.primaryMuscle}</Text>
                <Text style={{ width: "18%", textAlign: "right", color: "#475569" }}>
                  {m.previousBestLabel}
                </Text>
                <Text style={{ width: "22%", textAlign: "right" }}>{m.newBestLabel}</Text>
                <View style={{ width: "8%", alignItems: "flex-end" }}>
                  {m.isPr ? <Text style={styles.prBadge}>PR</Text> : <Text>OK</Text>}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* 4. Bitácora Detallada Sesión por Sesión */}
        <Text style={styles.sectionTitle}>3. Bitácora Detallada Sesión por Sesión</Text>
        {data.sessions.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text>No hay entrenamientos completados para los filtros indicados.</Text>
          </View>
        ) : (
          data.sessions.map((session) => (
            <View key={session.id} style={styles.sessionCard} wrap={false}>
              <View style={styles.sessionHead}>
                <View style={{ maxWidth: "70%" }}>
                  <Text style={styles.sessionTitle}>
                    {session.dateLabel} — {session.title}
                  </Text>
                  <Text style={styles.sessionMeta}>
                    {session.sessionTypeLabel} · {session.durationMinutes} min · Sensación:{" "}
                    {session.feelingLabel}
                    {session.preEnergy ? ` · Energía ${session.preEnergy}/5` : ""}
                    {session.perceivedFatigue
                      ? ` · Fatiga ${session.perceivedFatigue}/5`
                      : ""}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end" }}>
                  <Text style={{ fontSize: 8.5, fontFamily: "Helvetica-Bold" }}>
                    {formatNumberEs(Math.round(kgToUnit(session.totalVolumeKg, data.unit)))}{" "}
                    {data.unit}
                  </Text>
                  <Text style={styles.sessionMeta}>
                    {session.effectiveSets} series efectivas
                  </Text>
                </View>
              </View>

              <View style={styles.sessionBody}>
                {session.notes ? (
                  <Text style={styles.sessionNotes}>Notas: {session.notes}</Text>
                ) : null}

                {session.exercises.map((ex, idx) => (
                  <View key={`${session.id}-ex-${idx}`} style={{ marginBottom: 4 }}>
                    <View style={styles.exTitleRow}>
                      <Text style={styles.exName}>{ex.exerciseName}</Text>
                      <Text style={styles.exMeta}>
                        {ex.primaryMuscle} · {ex.modalityLabel}
                      </Text>
                    </View>

                    <View style={styles.tableHeader}>
                      <Text style={{ width: "12%" }}>Serie</Text>
                      <Text style={{ width: "22%" }}>Tipo</Text>
                      <Text style={{ width: "30%" }}>Carga / Lastre</Text>
                      <Text style={{ width: "22%" }}>Reps / Tiempo</Text>
                      <Text style={{ width: "14%", textAlign: "right" }}>RIR</Text>
                    </View>
                    {ex.sets.map((s) => (
                      <View
                        key={`${session.id}-ex-${idx}-s-${s.setNumber}`}
                        style={styles.tableRow}
                      >
                        <Text style={{ width: "12%" }}>S{s.setNumber}</Text>
                        <Text style={{ width: "22%", color: "#475569" }}>
                          {s.setTypeLabel}
                        </Text>
                        <Text style={{ width: "30%" }}>{s.loadLabel}</Text>
                        <Text style={{ width: "22%" }}>{s.workLabel}</Text>
                        <Text style={{ width: "14%", textAlign: "right" }}>
                          {s.rirLabel}
                        </Text>
                      </View>
                    ))}
                    {ex.notes ? (
                      <Text
                        style={{
                          fontSize: 7,
                          color: "#475569",
                          fontStyle: "italic",
                          marginTop: 2,
                        }}
                      >
                        Nota: {ex.notes}
                      </Text>
                    ) : null}
                  </View>
                ))}
              </View>
            </View>
          ))
        )}

        {/* Pie con numeración automática */}
        <View style={styles.footer} fixed>
          <Text>FuerzaLog · Reporte generado para {data.athleteName}</Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `Página ${pageNumber} de ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}
