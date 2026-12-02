<script setup vapor>
import { defineVaporAsyncComponent } from 'vue'

const A = defineVaporAsyncComponent(() => globalThis.loadChild('A'))
const B = defineVaporAsyncComponent(() => globalThis.loadChild('B'))
</script>

<template>
  <A />
  <B />
</template>
