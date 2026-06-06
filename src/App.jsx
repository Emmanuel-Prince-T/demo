import { useEffect, useState, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import './App.css'

const SENSORS = [
  // Rangée 1 (Haut) - Tuyau à y=32, Jars à y=36
  { id: 1, x: 18, y: 36, label: 'Capteur R1-A', row: 1, col: 1, dripperX: 18, pipeY: 32, soilY: 36.5, waterDelay: 5.2 + (78 - 18)/15 },
  { id: 2, x: 38, y: 36, label: 'Capteur R1-B', row: 1, col: 2, dripperX: 38, pipeY: 32, soilY: 36.5, waterDelay: 5.2 + (78 - 38)/15 },
  { id: 3, x: 58, y: 36, label: 'Capteur R1-C', row: 1, col: 3, dripperX: 58, pipeY: 32, soilY: 36.5, waterDelay: 5.2 + (78 - 58)/15 },

  // Rangée 2 (Milieu) - Tuyau à y=42, Jars à y=47
  { id: 4, x: 28, y: 47, label: 'Capteur R2-A', row: 2, col: 1, dripperX: 28, pipeY: 42, soilY: 47.5, waterDelay: 4.9 + (78 - 28)/15 },
  { id: 5, x: 48, y: 47, label: 'Capteur R2-B', row: 2, col: 2, dripperX: 48, pipeY: 42, soilY: 47.5, waterDelay: 4.9 + (78 - 48)/15 },
  { id: 6, x: 68, y: 47, label: 'Capteur R2-C', row: 2, col: 3, dripperX: 68, pipeY: 42, soilY: 47.5, waterDelay: 4.9 + (78 - 68)/15 },

  // Rangée 3 (Bas) - Tuyau à y=52, Jars à y=58
  { id: 7, x: 22, y: 58, label: 'Capteur R3-A', row: 3, col: 1, dripperX: 22, pipeY: 52, soilY: 58.5, waterDelay: 4.6 + (78 - 22)/15 },
  { id: 8, x: 52, y: 58, label: 'Capteur R3-B', row: 3, col: 2, dripperX: 52, pipeY: 52, soilY: 58.5, waterDelay: 4.6 + (78 - 52)/15 },
]

const PHASES = {
  IDLE: 'idle',
  ALERT: 'alert',
  IRRIGATING: 'irrigating',
  RESOLVED: 'resolved',
}

// Composant Baril d'Eau SVG
function BarrelGauge({ percentage }) {
  // Calculer la hauteur de l'eau
  const waterHeight = (140 * percentage) / 100
  const waterY = 145 - waterHeight

  return (
    <div className="barrel-card">
      <h3>Réservoir principal</h3>
      <div className="barrel-container">
        <svg viewBox="0 0 100 150" className="barrel-svg">
          <defs>
            <clipPath id="barrelClip">
              <rect x="5" y="5" width="90" height="140" rx="15" ry="15" />
            </clipPath>
            <linearGradient id="barrelWaterGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00d2ff" />
              <stop offset="40%" stopColor="#0088ff" />
              <stop offset="100%" stopColor="#0044cc" />
            </linearGradient>
            <linearGradient id="glassGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(255,255,255,0.15)" />
              <stop offset="20%" stopColor="rgba(255,255,255,0.05)" />
              <stop offset="90%" stopColor="rgba(255,255,255,0.02)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0.25)" />
            </linearGradient>
          </defs>

          {/* Liquid Fill clipped inside the barrel body */}
          <g clipPath="url(#barrelClip)">
            <rect
              x="5"
              y={waterY}
              width="90"
              height={waterHeight + 10}
              fill="url(#barrelWaterGrad)"
              className="barrel-liquid"
            />
            {/* Animated Wave 1 */}
            <path
              d={`M -100 ${waterY} Q -50 ${waterY - 3}, 0 ${waterY} T 100 ${waterY} T 200 ${waterY} L 200 150 L -100 150 Z`}
              fill="url(#barrelWaterGrad)"
              opacity="0.8"
              className="barrel-wave wave1"
            />
            {/* Animated Wave 2 (reverse/slower) */}
            <path
              d={`M -100 ${waterY} Q -50 ${waterY + 2}, 0 ${waterY} T 100 ${waterY} T 200 ${waterY} L 200 150 L -100 150 Z`}
              fill="url(#barrelWaterGrad)"
              opacity="0.5"
              className="barrel-wave wave2"
            />
          </g>

          {/* Barrel glass outline */}
          <rect
            x="5"
            y="5"
            width="90"
            height="140"
            rx="15"
            ry="15"
            fill="url(#glassGrad)"
            stroke="rgba(255, 255, 255, 0.12)"
            strokeWidth="3.5"
          />

          {/* Scale indicators */}
          <line x1="8" y1="40" x2="22" y2="40" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />
          <line x1="8" y1="75" x2="18" y2="75" stroke="rgba(255,255,255,0.18)" strokeWidth="1.5" />
          <line x1="8" y1="110" x2="22" y2="110" stroke="rgba(255,255,255,0.25)" strokeWidth="1.5" />

          <text x="28" y="43" fill="rgba(255,255,255,0.4)" fontSize="7" fontWeight="bold">75%</text>
          <text x="28" y="78" fill="rgba(255,255,255,0.3)" fontSize="7" fontWeight="bold">50%</text>
          <text x="28" y="113" fill="rgba(255,255,255,0.4)" fontSize="7" fontWeight="bold">25%</text>

          {/* Percentage overlay text in center */}
          <text
            x="50"
            y="85"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="18"
            fontWeight="800"
            style={{
              textShadow: '0 2px 10px rgba(0,0,0,0.5), 0 0 15px rgba(0,210,255,0.6)',
              fontFamily: 'Segoe UI, sans-serif'
            }}
          >
            {Math.round(percentage)}%
          </text>
        </svg>
      </div>
    </div>
  )
}

function Sensor({ sensor, moisture }) {
  let color = '#ff3333'
  let pulse = true
  let statusText = 'SEC'

  if (moisture >= 75) {
    color = '#22cc55'
    pulse = false
    statusText = 'OK'
  } else if (moisture > 30) {
    color = '#ffaa00'
    pulse = true
    statusText = 'ARROSE'
  }

  return (
    <motion.div
      className="sensor"
      style={{ left: `${sensor.x}%`, top: `${sensor.y}%` }}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      <motion.div
        className="sensor-led"
        style={{ borderColor: 'rgba(255,255,255,0.85)' }}
        animate={
          pulse
            ? {
                backgroundColor: [color, '#220000', color],
                boxShadow: [
                  `0 0 8px ${color}, 0 0 16px ${color}`,
                  `0 0 2px ${color}`,
                  `0 0 8px ${color}, 0 0 16px ${color}`,
                ],
              }
            : {
                backgroundColor: color,
                boxShadow: `0 0 8px ${color}, 0 0 16px ${color}`,
              }
        }
        transition={
          pulse
            ? { duration: 0.6, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.3 }
        }
      />
      <div className="sensor-label">
        <span className="sensor-name">{sensor.label}</span>
        <span className="sensor-value" style={{ color }}>{Math.round(moisture)}%</span>
      </div>
    </motion.div>
  )
}

function WaterSystem({ canvasRef }) {
  return (
    <div className="water-overlay-container">
      {/* Tubes physiques en arrière-plan (SVG d'origine) */}
      <svg
        className="water-overlay"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <g className="tube-base">
          {/* Main pipes */}
          <path d="M 82 78 L 82 62 L 78 62" fill="none" stroke="#222" strokeWidth="0.4" opacity="0.6" />
          <path d="M 78 62 L 78 52 L 12 52" fill="none" stroke="#222" strokeWidth="0.35" opacity="0.6" />
          <path d="M 78 62 L 78 42 L 12 42" fill="none" stroke="#222" strokeWidth="0.35" opacity="0.6" />
          <path d="M 78 62 L 78 32 L 12 32" fill="none" stroke="#222" strokeWidth="0.35" opacity="0.6" />
          
          {/* Vertical cords representing the structure */}
          <path d="M 20 32 L 20 58" fill="none" stroke="#444" strokeWidth="0.2" opacity="0.35" />
          <path d="M 40 32 L 40 58" fill="none" stroke="#444" strokeWidth="0.2" opacity="0.35" />
          <path d="M 60 32 L 60 58" fill="none" stroke="#444" strokeWidth="0.2" opacity="0.35" />
        </g>
      </svg>
      {/* Canvas interactif pour la simulation d'eau en surimpression */}
      <canvas ref={canvasRef} className="water-canvas" />
    </div>
  )
}

// Fonction de dessin d'un segment de colonne d'eau
function drawWaterColumn(ctx, pathType, front) {
  if (front <= 0) return

  ctx.beginPath()
  if (pathType === 'base') {
    ctx.moveTo(82, 78)
    if (front <= 16) {
      ctx.lineTo(82, 78 - front)
    } else {
      ctx.lineTo(82, 62)
      ctx.lineTo(82 - (front - 16), 62)
    }
  } else if (pathType === 'row3') {
    ctx.moveTo(78, 62)
    if (front <= 10) {
      ctx.lineTo(78, 62 - front)
    } else {
      ctx.lineTo(78, 52)
      ctx.lineTo(78 - (front - 10), 52)
    }
  } else if (pathType === 'row2') {
    ctx.moveTo(78, 62)
    if (front <= 20) {
      ctx.lineTo(78, 62 - front)
    } else {
      ctx.lineTo(78, 42)
      ctx.lineTo(78 - (front - 20), 42)
    }
  } else if (pathType === 'row1') {
    ctx.moveTo(78, 62)
    if (front <= 30) {
      ctx.lineTo(78, 62 - front)
    } else {
      ctx.lineTo(78, 32)
      ctx.lineTo(78 - (front - 30), 32)
    }
  }
  ctx.stroke()
}

// Obtenir la position sur un tracé de tuyau
function getPositionOnPath(pathType, dist) {
  if (pathType === 'base') {
    if (dist <= 16) {
      return { x: 82, y: 78 - dist }
    } else {
      return { x: 82 - (dist - 16), y: 62 }
    }
  } else if (pathType === 'row3') {
    if (dist <= 10) {
      return { x: 78, y: 62 - dist }
    } else {
      return { x: 78 - (dist - 10), y: 52 }
    }
  } else if (pathType === 'row2') {
    if (dist <= 20) {
      return { x: 78, y: 62 - dist }
    } else {
      return { x: 78 - (dist - 20), y: 42 }
    }
  } else if (pathType === 'row1') {
    if (dist <= 30) {
      return { x: 78, y: 62 - dist }
    } else {
      return { x: 78 - (dist - 30), y: 32 }
    }
  }
  return { x: 0, y: 0 }
}

export default function App() {
  const [isPlaying, setIsPlaying] = useState(true)
  const [speedFactor, setSpeedFactor] = useState(1.0)
  
  // Données de télémétrie pour le tableau de bord React (mises à jour à ~10fps)
  const [dbData, setDbData] = useState({
    time: 0,
    phase: PHASES.IDLE,
    barrelWaterLevel: 100,
    waterVolume: 0,
    moisture: SENSORS.map(() => 25),
    activeNozzles: 0,
    logs: [],
  })

  // Références Canvas et physique
  const canvasRef = useRef(null)
  const lastTimeRef = useRef(null)
  const lastReactUpdateRef = useRef(0)

  // Simulation state persisté dans un Ref pour fluidité maximale à 60fps
  const physicsRef = useRef({
    time: 0,
    particles: [], // bulles dans les tuyaux
    drops: [],     // gouttes qui tombent
    splashes: [],  // éclaboussures au sol
    fronts: { base: 0, row1: 0, row2: 0, row3: 0 },
    wetSpots: SENSORS.map(() => 0),
    moisture: SENSORS.map(() => 25),
    lastDripTime: SENSORS.map(() => 0),
    barrelWaterLevel: 100,
    waterVolume: 0,
  })

  // Synchroniser la simulation à un temps spécifique (pour le seek)
  const syncSimulationToTime = (t) => {
    const physics = physicsRef.current
    physics.time = t
    physics.particles = []
    physics.drops = []
    physics.splashes = []

    // Calculer les fronts d'eau
    physics.fronts.base = t < 3.5 ? 0 : Math.min(20, (t - 3.5) * 25)
    physics.fronts.row3 = t < 4.3 ? 0 : Math.min(76, (t - 4.3) * 22)
    physics.fronts.row2 = t < 4.3 ? 0 : Math.min(86, (t - 4.3) * 20)
    physics.fronts.row1 = t < 4.3 ? 0 : Math.min(96, (t - 4.3) * 18)

    // Calculer l'humidité et le sol mouillé
    SENSORS.forEach((sensor, idx) => {
      if (t < sensor.waterDelay) {
        physics.moisture[idx] = 25
        physics.wetSpots[idx] = 0
      } else {
        const wateringTime = Math.min(14.5, t) - sensor.waterDelay
        if (wateringTime <= 0) {
          physics.moisture[idx] = 25
          physics.wetSpots[idx] = 0
        } else {
          physics.moisture[idx] = Math.min(85, 25 + wateringTime * 12)
          physics.wetSpots[idx] = Math.min(1.0, wateringTime * 0.16)
        }
      }
    })

    // Calculer le réservoir
    if (t < 3.5) {
      physics.barrelWaterLevel = 100
    } else if (t < 14.5) {
      physics.barrelWaterLevel = Math.max(45, 100 - (t - 3.5) * 5.0)
    } else {
      physics.barrelWaterLevel = 45
    }
    physics.waterVolume = (100 - physics.barrelWaterLevel) * 0.08

    // Réinitialiser les timers de goutte
    physics.lastDripTime = SENSORS.map(() => t)

    // Mettre à jour l'état React immédiatement
    updateReactState(true)
  }

  // Mettre à jour l'état React pour le dashboard
  const updateReactState = (force = false) => {
    const physics = physicsRef.current
    const now = physics.time

    if (force || now - lastReactUpdateRef.current >= 0.08) {
      lastReactUpdateRef.current = now

      // Déterminer la phase actuelle
      let phase = PHASES.IDLE
      if (now >= 15.0) {
        phase = PHASES.RESOLVED
      } else if (now >= 3.5) {
        phase = PHASES.IRRIGATING
      } else if (now >= 1.5) {
        phase = PHASES.ALERT
      }

      // Calculer le nombre de goutteurs actifs
      let activeNozzles = 0
      if (phase === PHASES.IRRIGATING) {
        SENSORS.forEach((s) => {
          const vLen = s.row === 1 ? 30 : s.row === 2 ? 20 : 10
          const hLen = 78 - s.dripperX
          if (physics.fronts[`row${s.row}`] >= vLen + hLen) {
            activeNozzles++
          }
        })
      }

      // Générer les logs système en temps réel
      const logs = []
      logs.push({ t: 0.0, msg: 'ℹ️ Système initialisé. Mode automatique actif.', type: 'info' })
      if (now >= 1.5) {
        logs.push({ t: 1.5, msg: '⚠️ ALERTE : Humidité critique détectée (<30%) !', type: 'warning' })
      }
      if (now >= 3.5) {
        logs.push({ t: 3.5, msg: '💧 Activation de la pompe électrique à eau.', type: 'active' })
      }
      
      // Ajouter les logs de contact avec l'eau
      const wateredSensors = SENSORS.map((s, i) => ({ s, i }))
        .filter(item => now >= item.s.waterDelay)
        .sort((a, b) => a.s.waterDelay - b.s.waterDelay)
      
      wateredSensors.forEach(item => {
        logs.push({
          t: item.s.waterDelay,
          msg: `🌱 Début de l'irrigation : ${item.s.label}`,
          type: 'irrigate'
        })
      })

      if (now >= 14.5) {
        logs.push({ t: 14.5, msg: '🛑 Seuil d\'humidité cible atteint. Arrêt de la pompe.', type: 'info' })
      }
      if (now >= 15.0) {
        logs.push({ t: 15.0, msg: '✅ Simulation complétée. Humidité stabilisée à ~85%.', type: 'success' })
      }

      // Filtrer et garder les 4 logs les plus récents (du plus récent au plus ancien)
      const visibleLogs = logs
        .filter(l => now >= l.t)
        .sort((a, b) => b.t - a.t)
        .slice(0, 4)

      setDbData({
        time: now,
        phase,
        barrelWaterLevel: physics.barrelWaterLevel,
        waterVolume: physics.waterVolume,
        moisture: [...physics.moisture],
        activeNozzles,
        logs: visibleLogs,
      })
    }
  }

  // Cycle principal d'animation (Canvas + Physique)
  useEffect(() => {
    let animationFrameId
    
    const updatePhysics = (dt) => {
      const physics = physicsRef.current
      physics.time += dt

      // Boucle infinie à 18.0 secondes
      if (physics.time >= 18.0) {
        physics.time = 0
        physics.particles = []
        physics.drops = []
        physics.splashes = []
        physics.fronts = { base: 0, row1: 0, row2: 0, row3: 0 }
        physics.wetSpots = SENSORS.map(() => 0)
        physics.moisture = SENSORS.map(() => 25)
        physics.lastDripTime = SENSORS.map(() => 0)
        physics.barrelWaterLevel = 100
        physics.waterVolume = 0
        return
      }

      const t = physics.time
      const isIrrigating = t >= 3.5 && t < 14.5
      const isDraining = t >= 14.5 && t < 15.0

      // 1. Gérer les fronts d'eau
      if (isIrrigating) {
        physics.fronts.base = Math.min(20, physics.fronts.base + dt * 25)
        if (physics.fronts.base >= 20) {
          physics.fronts.row3 = Math.min(76, physics.fronts.row3 + dt * 22)
          physics.fronts.row2 = Math.min(86, physics.fronts.row2 + dt * 20)
          physics.fronts.row1 = Math.min(96, physics.fronts.row1 + dt * 18)
        }
      } else if (isDraining || t >= 15.0 || t < 1.5) {
        // L'eau se retire lentement
        physics.fronts.base = Math.max(0, physics.fronts.base - dt * 30)
        physics.fronts.row3 = Math.max(0, physics.fronts.row3 - dt * 25)
        physics.fronts.row2 = Math.max(0, physics.fronts.row2 - dt * 25)
        physics.fronts.row1 = Math.max(0, physics.fronts.row1 - dt * 25)
      }

      // 2. Particules dans les tuyaux (bulles)
      if (isIrrigating) {
        // Générer des bulles dans le tronc principal
        if (Math.random() < 0.35 && physics.fronts.base < 20) {
          physics.particles.push({
            id: Math.random(),
            path: 'base',
            dist: 0,
            speed: 16 + Math.random() * 8,
            size: 0.12 + Math.random() * 0.12,
            alpha: 0.5 + Math.random() * 0.5,
          })
        }
      }

      // Mettre à jour et filtrer les particules
      physics.particles = physics.particles.map(p => {
        p.dist += p.speed * dt
        return p
      }).filter(p => {
        // Si elle arrive à la fin du tronc principal, elle se divise dans les rangées
        if (p.path === 'base' && p.dist >= 20) {
          const splitChance = 0.4
          if (physics.fronts.row1 > 0 && Math.random() < splitChance) {
            physics.particles.push({ id: Math.random(), path: 'row1', dist: 0, speed: 12 + Math.random() * 6, size: p.size, alpha: p.alpha })
          }
          if (physics.fronts.row2 > 0 && Math.random() < splitChance) {
            physics.particles.push({ id: Math.random(), path: 'row2', dist: 0, speed: 12 + Math.random() * 6, size: p.size, alpha: p.alpha })
          }
          if (physics.fronts.row3 > 0 && Math.random() < splitChance) {
            physics.particles.push({ id: Math.random(), path: 'row3', dist: 0, speed: 12 + Math.random() * 6, size: p.size, alpha: p.alpha })
          }
          return false // supprimer la particule de base
        }

        // Vérifier si la particule dépasse le front d'eau
        const currentFront = physics.fronts[p.path]
        if (p.dist > currentFront) return false

        // Fin de tuyau horizontal (x = 12)
        const maxDist = p.path === 'row1' ? 96 : p.path === 'row2' ? 86 : 76
        if (p.dist >= maxDist) return false

        return true
      })

      // 3. Génération de gouttes depuis les buses
      SENSORS.forEach((sensor, idx) => {
        const vLen = sensor.row === 1 ? 30 : sensor.row === 2 ? 20 : 10
        const hLen = 78 - sensor.dripperX
        const arrivalFront = vLen + hLen
        const isReached = physics.fronts[`row${sensor.row}`] >= arrivalFront

        if (isReached && isIrrigating) {
          const dripInterval = 0.25 // goutte toutes les 250ms environ
          if (t - physics.lastDripTime[idx] >= dripInterval) {
            physics.lastDripTime[idx] = t + (Math.random() * 0.08 - 0.04) // jitter
            
            physics.drops.push({
              id: Math.random(),
              x: sensor.dripperX,
              y: sensor.pipeY,
              vy: 6.0, // vitesse initiale
              targetY: sensor.soilY,
              plantIdx: idx,
            })
          }
        }
      })

      // Mettre à jour les gouttes
      physics.drops = physics.drops.map(d => {
        d.vy += 32 * dt // accélération gravité
        d.y += d.vy * dt
        return d
      }).filter(d => {
        if (d.y >= d.targetY) {
          // Impact ! Création d'éclaboussures
          for (let i = 0; i < 5; i++) {
            physics.splashes.push({
              id: Math.random(),
              x: d.x,
              y: d.targetY,
              vx: (Math.random() - 0.5) * 6,
              vy: -Math.random() * 8 - 4,
              life: 1.0,
              decay: 2.2 + Math.random() * 1.5,
            })
          }

          // Augmentation de l'humidité et de l'effet terreau mouillé
          physics.moisture[d.plantIdx] = Math.min(85, physics.moisture[d.plantIdx] + 1.25)
          physics.wetSpots[d.plantIdx] = Math.min(1.0, physics.wetSpots[d.plantIdx] + 0.04)

          return false // Goutte détruite
        }
        return true
      })

      // 4. Mettre à jour les éclaboussures
      physics.splashes = physics.splashes.map(s => {
        s.vy += 35 * dt // gravité sur les projections
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.life -= s.decay * dt
        return s
      }).filter(s => s.life > 0)

      // 5. Baisser le réservoir d'eau
      if (isIrrigating) {
        physics.barrelWaterLevel = Math.max(45, 100 - (t - 3.5) * 5.0)
      }
      physics.waterVolume = (100 - physics.barrelWaterLevel) * 0.08
    }

    const drawCanvas = () => {
      const canvas = canvasRef.current
      if (!canvas) return
      
      const ctx = canvas.getContext('2d')
      if (!ctx) return

      // Réinitialiser la matrice de transformation
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      
      // Ajuster le buffer physique du Canvas à la taille d'affichage écran (DPR)
      const rect = canvas.getBoundingClientRect()
      const dpr = window.devicePixelRatio || 1
      const targetW = Math.round(rect.width * dpr)
      const targetH = Math.round(rect.height * dpr)

      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW
        canvas.height = targetH
      }

      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // Mettre à l'échelle pour dessiner en coordonnées virtuelles (0-100)
      ctx.scale(canvas.width / 100, canvas.height / 100)

      const physics = physicsRef.current

      // A. Dessiner les taches humides sur le terreau
      SENSORS.forEach((sensor, idx) => {
        const wetness = physics.wetSpots[idx]
        if (wetness > 0) {
          const rx = wetness * 3.6
          const ry = wetness * 1.1

          const grad = ctx.createRadialGradient(
            sensor.x, sensor.soilY, 0,
            sensor.x, sensor.soilY, rx
          )
          grad.addColorStop(0, 'rgba(12, 18, 10, 0.78)')
          grad.addColorStop(0.5, 'rgba(12, 18, 10, 0.35)')
          grad.addColorStop(1, 'rgba(12, 18, 10, 0)')

          ctx.save()
          ctx.beginPath()
          ctx.ellipse(sensor.x, sensor.soilY, rx, ry, 0, 0, Math.PI * 2)
          ctx.fillStyle = grad
          ctx.fill()
          ctx.restore()
        }
      })

      // B. Dessiner la colonne d'eau lumineuse dans les tuyaux
      const drawGlowPipe = (pathType, front) => {
        if (front <= 0) return

        ctx.save()
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'

        // Couche 1 : Halo large transparent
        ctx.lineWidth = 0.95
        ctx.strokeStyle = 'rgba(0, 190, 255, 0.22)'
        drawWaterColumn(ctx, pathType, front)

        // Couche 2 : Cœur de couleur cyan
        ctx.lineWidth = 0.58
        ctx.strokeStyle = 'rgba(0, 220, 255, 0.65)'
        drawWaterColumn(ctx, pathType, front)

        // Couche 3 : Filet blanc interne très brillant
        ctx.lineWidth = 0.22
        ctx.strokeStyle = '#ffffff'
        drawWaterColumn(ctx, pathType, front)

        ctx.restore()
      }

      drawGlowPipe('base', physics.fronts.base)
      drawGlowPipe('row3', physics.fronts.row3)
      drawGlowPipe('row2', physics.fronts.row2)
      drawGlowPipe('row1', physics.fronts.row1)

      // C. Dessiner les bulles d'air/particules d'eau
      ctx.save()
      physics.particles.forEach(p => {
        const pos = getPositionOnPath(p.path, p.dist)
        ctx.beginPath()
        ctx.arc(pos.x, pos.y, p.size, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(200, 248, 255, ${p.alpha})`
        ctx.fill()
      })
      ctx.restore()

      // D. Dessiner les gouttes d'eau avec effet de traînée (vitesse)
      ctx.save()
      ctx.strokeStyle = 'rgba(0, 210, 255, 0.88)'
      ctx.lineWidth = 0.38
      ctx.lineCap = 'round'
      physics.drops.forEach(d => {
        ctx.beginPath()
        ctx.moveTo(d.x, d.y - 1.2) // longueur proportionnelle à la vitesse
        ctx.lineTo(d.x, d.y)
        ctx.stroke()
      })
      ctx.restore()

      // E. Dessiner les gouttes de projection d'impact (splashes)
      ctx.save()
      physics.splashes.forEach(s => {
        ctx.beginPath()
        ctx.arc(s.x, s.y, 0.16, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(100, 230, 255, ${s.life})`
        ctx.fill()
      })
      ctx.restore()
    }

    const loop = (now) => {
      if (lastTimeRef.current === null) {
        lastTimeRef.current = now
      }

      const deltaMs = now - lastTimeRef.current
      lastTimeRef.current = now

      // Éviter des sauts géants lors d'un tab-out
      const dt = Math.min(0.05, deltaMs / 1000) * speedFactor

      if (isPlaying) {
        updatePhysics(dt)
      }
      
      // Dessiner à chaque frame pour fluidité maximale
      drawCanvas()
      
      // Mettre à jour l'état React à ~12fps
      updateReactState()

      animationFrameId = requestAnimationFrame(loop)
    }

    animationFrameId = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(animationFrameId)
    }
  }, [isPlaying, speedFactor])

  // Rechercher un point dans le temps (seek)
  const handleSeek = (e) => {
    const val = parseFloat(e.target.value)
    syncSimulationToTime(val)
  }

  // Relancer la démo
  const restart = () => {
    syncSimulationToTime(0)
  }

  const alertMessage =
    dbData.phase === PHASES.RESOLVED
      ? 'Humidité rétablie — Irrigation terminée'
      : 'Humidité basse détectée — Activation de l\'irrigation'

  const showAlert = dbData.phase !== PHASES.IDLE

  return (
    <div className="app">
      <header className="header">
        <h1>Jardin vertical automatisé</h1>
        <p className="subtitle">IoT Real-Time Dashboard &amp; Fluid Physics Simulation</p>
      </header>

      <div className="app-main-layout">
        {/* Colonne de Gauche : La maquette interactive */}
        <div className="scene-column">
          <div className="scene-wrapper">
            <div className="scene">
              <img
                src="/garden-prototype.png"
                alt="Prototype de jardin vertical avec irrigation"
                className="garden-image"
              />

              <WaterSystem canvasRef={canvasRef} />

              {SENSORS.map((sensor, idx) => (
                <Sensor key={sensor.id} sensor={sensor} moisture={dbData.moisture[idx]} />
              ))}

              <AnimatePresence>
                {(dbData.phase === PHASES.IRRIGATING && dbData.time < 14.5) && (
                  <motion.div
                    className="pump-indicator"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                  >
                    <motion.div
                      className="pump-glow"
                      animate={{
                        boxShadow: [
                          '0 0 20px #00ccff',
                          '0 0 40px #00ccff',
                          '0 0 20px #00ccff',
                        ],
                      }}
                      transition={{ duration: 0.8, repeat: Infinity }}
                    />
                    <div className="pump-text">
                      <span className="pump-title">POMPE ON</span>
                      <span className="pump-rate">Débit: 0.38 L/s</span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {showAlert && (
                  <motion.div
                    className={`alert-banner ${dbData.phase === PHASES.RESOLVED ? 'success' : 'warning'}`}
                    initial={{ y: -80, opacity: 0, x: '-50%' }}
                    animate={{ y: 0, opacity: 1, x: '-50%' }}
                    exit={{ y: -80, opacity: 0, x: '-50%' }}
                    transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                  >
                    <span className="alert-icon">
                      {dbData.phase === PHASES.RESOLVED ? '✓' : '⚠'}
                    </span>
                    <div>
                      <strong>{alertMessage}</strong>
                      {dbData.phase === PHASES.ALERT && (
                        <p className="alert-detail">
                          Capteurs d&apos;humidité signalent un sol sec (&lt;30%)
                        </p>
                      )}
                      {dbData.phase === PHASES.IRRIGATING && (
                        <p className="alert-detail">
                          Pompe active. Irrigation progressive en cours ({dbData.activeNozzles}/8 buses)
                        </p>
                      )}
                      {dbData.phase === PHASES.RESOLVED && (
                        <p className="alert-detail">
                          Toutes les plantes ont reçu la quantité d&apos;eau requise
                        </p>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>

        {/* Colonne de Droite : Dashboard de contrôle */}
        <div className="dashboard-column">
          {/* Panneau de contrôle de la démo */}
          <div className="control-card">
            <div className="control-header">
              <span className="status-badge" data-phase={dbData.phase}>
                <span className="status-badge-dot" />
                {dbData.phase === PHASES.IDLE && 'Initialisation'}
                {dbData.phase === PHASES.ALERT && 'Alerte active'}
                {dbData.phase === PHASES.IRRIGATING && 'Irrigation en cours'}
                {dbData.phase === PHASES.RESOLVED && 'Système stabilisé'}
              </span>
              <div className="control-buttons">
                <button
                  type="button"
                  className="control-btn"
                  onClick={() => setIsPlaying(!isPlaying)}
                  title={isPlaying ? 'Pause' : 'Lecture'}
                >
                  {isPlaying ? '⏸' : '▶'}
                </button>
                <button
                  type="button"
                  className="control-btn"
                  onClick={restart}
                  title="Recommencer la simulation"
                >
                  ↺
                </button>
              </div>
            </div>

            {/* Barre de temps interactive */}
            <div className="timeline-section">
              <div className="timeline-labels">
                <span className="time-text">Simulation : <strong>{dbData.time.toFixed(1)}s</strong> / 18.0s</span>
                <span className="speed-selector">
                  <span className={`speed-opt ${speedFactor === 0.5 ? 'active' : ''}`} onClick={() => setSpeedFactor(0.5)}>0.5x</span>
                  <span className={`speed-opt ${speedFactor === 1.0 ? 'active' : ''}`} onClick={() => setSpeedFactor(1.0)}>1x</span>
                  <span className={`speed-opt ${speedFactor === 2.0 ? 'active' : ''}`} onClick={() => setSpeedFactor(2.0)}>2x</span>
                </span>
              </div>
              <input
                type="range"
                min="0"
                max="18"
                step="0.05"
                value={dbData.time}
                onChange={handleSeek}
                className="timeline-slider"
              />
            </div>
          </div>

          {/* Niveau de réservoir et Volume distribué */}
          <div className="stats-row">
            <BarrelGauge percentage={dbData.barrelWaterLevel} />

            <div className="telemetry-card">
              <h3>Télémesures IoT</h3>
              <div className="telemetry-grid">
                <div className="telemetry-item">
                  <span className="telemetry-label">Eau distribuée</span>
                  <span className="telemetry-value cyan">{dbData.waterVolume.toFixed(2)} L</span>
                </div>
                <div className="telemetry-item">
                  <span className="telemetry-label">Goutteurs actifs</span>
                  <span className="telemetry-value">{dbData.activeNozzles} / 8</span>
                </div>
                <div className="telemetry-item">
                  <span className="telemetry-label">Flux d&apos;eau</span>
                  <span className="telemetry-value">
                    {dbData.phase === PHASES.IRRIGATING && dbData.time < 14.5 ? '0.38 L/s' : '0.00 L/s'}
                  </span>
                </div>
                <div className="telemetry-item">
                  <span className="telemetry-label">État Pompe</span>
                  <span className={`telemetry-value status-glow ${dbData.phase === PHASES.IRRIGATING && dbData.time < 14.5 ? 'on' : 'off'}`}>
                    {dbData.phase === PHASES.IRRIGATING && dbData.time < 14.5 ? 'ACTIVE' : 'INACTIVE'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* États individuels des capteurs d'humidité */}
          <div className="sensors-panel-card">
            <h3>Humidité des sols par rangée</h3>
            <div className="sensors-grid-dashboard">
              {SENSORS.map((sensor, idx) => {
                const moist = dbData.moisture[idx]
                let stateBadge = 'SEC'
                let themeClass = 'dry'
                
                if (moist >= 75) {
                  stateBadge = 'OK'
                  themeClass = 'wet'
                } else if (moist > 30) {
                  stateBadge = 'ARROSE'
                  themeClass = 'watering'
                }

                return (
                  <div key={sensor.id} className="sensor-db-card">
                    <div className="sensor-db-info">
                      <span className="sensor-db-label">{sensor.label}</span>
                      <span className={`sensor-db-badge ${themeClass}`}>{stateBadge}</span>
                    </div>
                    <div className="sensor-db-progress-row">
                      <div className="progress-bg">
                        <div
                          className={`progress-bar-fill ${themeClass}`}
                          style={{ width: `${moist}%` }}
                        />
                      </div>
                      <span className="progress-num">{Math.round(moist)}%</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Console d'événements */}
          <div className="console-card">
            <h3>Console d&apos;événements système</h3>
            <div className="console-lines">
              {dbData.logs.map((log, index) => (
                <div key={index} className={`console-line ${log.type}`}>
                  <span className="console-time">[{log.t.toFixed(1)}s]</span>
                  <span className="console-msg">{log.msg}</span>
                </div>
              ))}
              {dbData.logs.length === 0 && (
                <div className="console-placeholder">Attente d&apos;événements...</div>
              )}
            </div>
          </div>
        </div>
      </div>

      <footer className="footer">
        <p>
          Simulateur de distribution de fluides IoT &copy; {new Date().getFullYear()} · Tous droits réservés.
        </p>
      </footer>
    </div>
  )
}
