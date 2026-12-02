<script setup vapor>
import { useId } from 'vue'

const id = useId()
</script>

<template>
  <p :id="id">{{ id }}</p>
</template>
