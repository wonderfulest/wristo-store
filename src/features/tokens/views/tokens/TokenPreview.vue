<template>
  <div class="preview">
    <div class="content"><slot /></div>
    <div class="watch" aria-hidden="true">
      <div class="dial">
        <span>MON　12 / 07</span>
        <strong>15:30</strong>
        <span>{{ value }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{ value: string }>()
</script>

<style scoped>
.preview {
  background: radial-gradient(ellipse at 100% 0, #184941, transparent 65%), #102624;
  color: white;
  padding: 28px 32px;
  border-radius: 20px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 240px;
  gap: 24px;
  align-items: center;
}
.watch {
  margin: auto;
  width: 196px;
  height: 196px;
  border-radius: 50%;
  background: repeating-conic-gradient(#60847e 0 1deg, transparent 1deg 6deg), #061312;
  border: 6px solid #061312;
  box-shadow: 0 0 0 3px #57716b, 0 0 0 8px #071716, 0 10px 28px #0006;
  display: grid;
  place-items: center;
}
.dial {
  width: 172px;
  height: 172px;
  background: #061312;
  border-radius: 50%;
  text-align: center;
  padding-top: 30px;
  color: #82efcc;
  font: bold 14px/1.5 Avenir, sans-serif;
}
.dial strong { display: block; font-size: 54px; line-height: 1.2; letter-spacing: -3px; color: white; }
.dial span { display: block; margin: auto; width: 128px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
@media (max-width: 960px) {
  .preview { display: block; padding: 20px 16px; }
  .watch { display: none; }
}
</style>
