<template>
  <header class="border-b">
    <nav aria-label="Pages" class="flex gap-4 px-6 py-3">
      <NuxtLink to="/" active-class="underline" data-testid="nav-home"
        >Home</NuxtLink
      >
      <NuxtLink to="/about" active-class="underline" data-testid="nav-about"
        >About</NuxtLink
      >
    </nav>
  </header>
</template>
