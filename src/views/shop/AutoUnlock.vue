<template>
  <div class="auto-unlock-container">
    <section class="unlock-card" aria-labelledby="auto-unlock-title">
      <div class="watch" aria-hidden="true">
        <span v-for="n in 4" :key="n" class="ripple" :style="{ animationDelay: -n + 's' }" />
        <img src="@/assets/checkout/unlock.webp" alt="" width="1106" height="1413" />
      </div>
      <div class="details">
        <p class="confirmed">
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="m5 10 3.5 3.5 6.5-7" />
          </svg>
          Purchase confirmed
        </p>
        <h1 id="auto-unlock-title">Unlocking your watch</h1>
        <p class="summary">Keep Connect IQ open and your watch connected until the progress circle closes.</p>
        <div class="instructions">
          <div class="instruction">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            <div>
              <h2>Usually within 5 minutes</h2>
              <p>Timing starts when the circle closes.</p>
            </div>
          </div>
          <div class="instruction">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <rect x="2" y="5" width="20" height="14" rx="3" />
              <path d="m3 7 9 6 9-6" />
            </svg>
            <div>
              <h2>Signing up later?</h2>
              <p>Use the same email as your purchase.</p>
            </div>
          </div>
        </div>
        <button type="button" @click="goToHome">
          Go to Home
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 12h16m-7-7 7 7-7 7" />
          </svg>
        </button>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { useShopOptionsStore } from '@/store/shopOptions'

const router = useRouter()
const store = useShopOptionsStore()

const subscriptionInfo = computed(() => store.subscriptionInfo)
const purchaseInfo = computed(() => store.purchaseInfo)

onMounted(() => {
  // Redirect to home if no subscription or purchase info is available
  if (!subscriptionInfo.value && !purchaseInfo.value) {
    router.push('/')
  }
})

const goToHome = () => {
  router.push('/')
}
</script>

<style scoped>
.auto-unlock-container {
  display: grid;
  place-items: center;
  min-height: calc(100svh - var(--header-height, 72px));
  padding: 40px 4vw;
  background: #fdf9f2;
  color: #10100f;
}

.unlock-card {
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: center;
  gap: 4%;
  width: min(100%, 1200px);
}

.watch {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: 1;
  background: radial-gradient(circle, #ffe4ad80, transparent 71%);
}

.watch::before {
  content: '';
  position: absolute;
  bottom: 1%;
  width: 75%;
  height: 10%;
  background: radial-gradient(ellipse, #46290470, transparent 70%);
  filter: blur(5px);
}

.watch img {
  position: relative;
  width: 68%;
  height: auto;
}

.ripple {
  position: absolute;
  inset: 0;
  border: 1px solid #e4a433;
  border-radius: 50%;
  animation: expand 4s linear infinite;
}

@keyframes expand {
  from { transform: scale(.56); opacity: 0; }
  30% { opacity: .28; }
  to { transform: scale(1.05); opacity: 0; }
}

p, h1, h2 { margin: 0; }

svg {
  flex: none;
  width: 1em;
  height: 1em;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  stroke-width: 1.7;
}

.confirmed {
  display: flex;
  align-items: center;
  gap: .6em;
  color: #306925;
  font-weight: 700;
  font-size: clamp(17px, 2vw, 24px);
}

.confirmed svg {
  width: 1.55em;
  height: 1.55em;
  background: #daebca;
  border-radius: 50%;
  stroke-width: 2.6;
}

h1 {
  margin: .4em 0;
  font-size: clamp(30px, 4.05vw, 52px);
  line-height: 1.12;
  font-weight: 800;
  letter-spacing: -.045em;
}

.summary {
  font-size: clamp(17px, 1.85vw, 23px);
  line-height: 1.4;
  color: #686059;
  text-wrap: pretty;
}

.instructions {
  margin: 1.7em 0;
  padding: 0 1em;
  border: 1px solid #ddd4c6;
  border-radius: 18px;
  background: #ffffff69;
  font-size: clamp(15px, 1.4vw, 18px);
}

.instruction {
  display: flex;
  align-items: center;
  padding: 1.1em .4em;
  gap: 1em;
  line-height: 1.4;
}

.instruction + .instruction { border-top: 1px solid #e3dcd1; }
.instruction svg { color: #b67406; font-size: 2.2em; }
.instruction p { color: #655e57; }
h2 { font-size: 1.16em; font-weight: 700; }

button {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: .7em;
  width: 100%;
  min-height: 60px;
  border: none;
  border-radius: 999px;
  background: #080807;
  color: white;
  font-size: 19px;
  font-weight: 700;
  cursor: pointer;
}

button:hover { background: #312d26; }
button:focus-visible { outline: 3px solid #ad7415; outline-offset: 4px; }

@media (max-width: 760px) {
  .auto-unlock-container { padding: 12px 4vw calc(24px + env(safe-area-inset-bottom)); }
  .unlock-card { grid-template-columns: 1fr; gap: 12px; max-width: 480px; }
  .watch { width: min(100%, 39svh); margin: auto; }
  .confirmed { justify-content: center; }
  h1, .summary { text-align: center; }
  h1 { font-size: clamp(25px, 7.6vw, 38px); }
  .summary { font-size: clamp(15px, 4.3vw, 19px); }
  .instructions { margin: 1.45em 0; padding: 0 .85em; font-size: clamp(13px, 3.55vw, 16px); }
  .instruction { padding: 1em 0; gap: .85em; }
  button { min-height: 52px; font-size: 17px; }
}

@media (prefers-reduced-motion: reduce) {
  .ripple { animation-play-state: paused; }
}
</style>
