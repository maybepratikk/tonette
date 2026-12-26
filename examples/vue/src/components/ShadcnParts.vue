<script setup lang="ts">
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { shallowRef } from "vue";

const emit = defineEmits<{ did: [what: string] }>();

const grid = shallowRef(false);
</script>

<template>
  <Button data-testid="ui-button" @click="emit('did', 'shadcn button')">
    Button
  </Button>
  <Button
    variant="outline"
    data-testid="ui-button-outline"
    @click="emit('did', 'shadcn outline button')"
  >
    Outline
  </Button>
  <Switch
    data-testid="ui-switch"
    aria-label="Wi-Fi"
    @update:model-value="emit('did', `shadcn switch ${$event ? 'on' : 'off'}`)"
  />
  <Checkbox
    data-testid="ui-checkbox"
    aria-label="Agree"
    @update:model-value="
      emit('did', `shadcn checkbox ${$event ? 'on' : 'off'}`)
    "
  />

  <Tabs
    default-value="account"
    @update:model-value="emit('did', `shadcn tab ${$event}`)"
  >
    <TabsList aria-label="Settings">
      <TabsTrigger value="account" data-testid="ui-tab-account">
        Account
      </TabsTrigger>
      <TabsTrigger value="password" data-testid="ui-tab-password">
        Password
      </TabsTrigger>
    </TabsList>
    <TabsContent value="account">Your account.</TabsContent>
    <TabsContent value="password">Your password.</TabsContent>
  </Tabs>

  <Dialog
    @update:open="emit('did', `shadcn dialog ${$event ? 'opened' : 'closed'}`)"
  >
    <DialogTrigger as-child>
      <Button variant="outline" data-testid="ui-dialog-open">
        Open shadcn dialog
      </Button>
    </DialogTrigger>
    <DialogContent data-testid="ui-dialog">
      <DialogHeader>
        <DialogTitle>Share this file</DialogTitle>
        <DialogDescription>Anyone with the link can see it.</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <DialogClose as-child>
          <Button data-testid="ui-dialog-done">Done</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  </Dialog>

  <DropdownMenu
    @update:open="emit('did', `shadcn menu ${$event ? 'opened' : 'closed'}`)"
  >
    <DropdownMenuTrigger as-child>
      <Button variant="outline" data-testid="ui-menu-open">
        Open shadcn menu
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent data-testid="ui-menu">
      <DropdownMenuItem
        data-testid="ui-menu-copy"
        @select="emit('did', 'shadcn menu: Copy')"
      >
        Copy
      </DropdownMenuItem>
      <DropdownMenuCheckboxItem v-model="grid" data-testid="ui-menu-grid">
        Show grid
      </DropdownMenuCheckboxItem>
    </DropdownMenuContent>
  </DropdownMenu>
</template>
