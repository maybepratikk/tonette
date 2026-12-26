<script setup lang="ts">
import BoundRest from "./BoundRest.vue";
import FancyButton from "./FancyButton.vue";
import InnerAttrs from "./InnerAttrs.vue";
import KeepsAttrs from "./KeepsAttrs.vue";
import TwoListeners from "./TwoListeners.vue";
import TwoRoots from "./TwoRoots.vue";

const emit = defineEmits<{ did: [what: string] }>();

const rest = {
  type: "button",
  class: "control",
  "data-testid": "bound-rest",
  onClick: () => emit("did", "Bound rest"),
};
</script>

<template>
  <TwoRoots @did="emit('did', $event)" />
  <InnerAttrs data-testid="inner-attrs" @click="emit('did', 'Inner attrs')">
    Inner attrs
  </InnerAttrs>
  <KeepsAttrs title="This never arrives" @did="emit('did', $event)">
    Keeps attrs
  </KeepsAttrs>
  <BoundRest :rest="rest">Bound rest</BoundRest>
  <FancyButton data-testid="fancy-first" @click="emit('did', 'Fancy one')">
    Fancy one
  </FancyButton>
  <FancyButton data-testid="fancy-second" @click="emit('did', 'Fancy two')">
    Fancy two
  </FancyButton>
  <TwoListeners
    data-testid="two-listeners"
    @click="emit('did', 'Two listeners')"
  />
  <div
    class="cursor-pointer rounded-md border border-dashed px-3 py-1.5"
    data-testid="click-div"
    @click="emit('did', 'Pressed the div')"
  >
    A div with a click
  </div>
</template>
