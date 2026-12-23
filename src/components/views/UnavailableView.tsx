import React, { useState } from 'react';
import { Lock, Unlock, Play, Trash2 } from 'lucide-react';
import type { PlayableChannel } from '../../types/iptv';
import { ChannelLogo } from '../ChannelLogo';
import { DEFAULT_UNAVAILABLE_PIN_HASH } from '../../lib/storage';

async function hashPin(pin: string): Promise<string> {
  const bytes = new TextEncoder().encode(pin);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

interface UnavailableViewProps {
  channels: PlayableChannel[];
  pinHash: string;
  onChangePin: (hash: string) => void;
  onRemove: (channelId: string) => void;
  onPlay: (channel: PlayableChannel) => void;
}

export const UnavailableView: React.FC<UnavailableViewProps> = ({ channels, pinHash, onChangePin, onRemove, onPlay }) => {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [changingPin, setChangingPin] = useState(false);
  const [error, setError] = useState('');

  const unlock = async (event: React.FormEvent) => {
    event.preventDefault();
    if (await hashPin(pin) === pinHash) {
      setUnlocked(true);
      setPin('');
      setError('');
    } else {
      setError('Incorrect PIN. Try again.');
      setPin('');
    }
  };

  const updatePin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newPin.length < 4 || !/^\d{4,8}$/.test(newPin)) {
      setError('Choose a PIN with 4–8 digits.');
      return;
    }
    if (newPin !== confirmPin) {
      setError('The new PINs do not match.');
      return;
    }
    onChangePin(await hashPin(newPin));
    setNewPin('');
    setConfirmPin('');
    setChangingPin(false);
    setError('PIN updated.');
  };

  if (!unlocked) return (
    <div className="mx-auto max-w-md rounded-2xl border border-[#262626] bg-[#111111] p-7 sm:p-10 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1A1A1A] text-[#A1A1AA]"><Lock className="h-7 w-7" /></div>
      <h1 className="font-display text-2xl font-bold text-white">Unavailable</h1>
      <p className="mt-2 text-sm text-[#A1A1AA]">This collection is kept out of normal browsing. Enter your PIN to view it.</p>
      <form onSubmit={unlock} className="mt-6 space-y-3">
        <label htmlFor="unavailable-pin" className="sr-only">PIN</label>
        <input id="unavailable-pin" type="password" inputMode="numeric" autoComplete="off" maxLength={8} value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0,8))} placeholder="Enter PIN" className="h-12 w-full rounded-xl border border-[#333] bg-black px-4 text-center text-lg tracking-[0.35em] text-white outline-none focus:border-cyan-400" />
        <button type="submit" disabled={pin.length < 4} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 font-semibold text-black disabled:opacity-40"><Unlock className="h-4 w-4" /> Unlock collection</button>
      </form>
      {error && <p role="status" className="mt-3 text-sm text-rose-300">{error}</p>}
      <p className="mt-5 text-xs text-[#737373]">{pinHash === DEFAULT_UNAVAILABLE_PIN_HASH ? 'First-time PIN: 0000. ' : ''}This is a casual household privacy gate, not strong security.</p>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="font-display text-2xl sm:text-3xl font-bold text-white">Unavailable</h1><p className="mt-1 text-sm text-[#A1A1AA]">{channels.length} saved channel{channels.length === 1 ? '' : 's'} · hidden from regular browsing</p></div>
        <div className="flex gap-2">
          <button type="button" onClick={() => { setUnlocked(false); setChangingPin(false); }} className="rounded-lg border border-[#333] px-3 py-2 text-sm text-[#D4D4D8]">Lock</button>
          <button type="button" onClick={() => { setChangingPin((value) => !value); setError(''); }} className="rounded-lg border border-[#333] px-3 py-2 text-sm text-[#D4D4D8]">Change PIN</button>
        </div>
      </div>
      {changingPin && <form onSubmit={updatePin} className="max-w-md rounded-xl border border-[#262626] bg-[#111] p-4 space-y-3"><h2 className="font-semibold">Set a new PIN</h2><input aria-label="New PIN" type="password" inputMode="numeric" maxLength={8} value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g,'').slice(0,8))} placeholder="New PIN (4–8 digits)" className="h-11 w-full rounded-lg border border-[#333] bg-black px-3 text-white"/><input aria-label="Confirm new PIN" type="password" inputMode="numeric" maxLength={8} value={confirmPin} onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g,'').slice(0,8))} placeholder="Confirm new PIN" className="h-11 w-full rounded-lg border border-[#333] bg-black px-3 text-white"/><button className="rounded-lg bg-cyan-400 px-4 py-2 font-semibold text-black">Save PIN</button></form>}
      {error && <p role="status" className="text-sm text-[#A1A1AA]">{error}</p>}
      {channels.length === 0 ? <div className="rounded-2xl border border-[#262626] bg-[#111] p-10 text-center text-sm text-[#A1A1AA]">No channels in this collection yet. Use the lock icon on a channel card in Live TV to add one.</div> : <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{channels.map((channel) => <article key={channel.id} className="flex items-center gap-3 rounded-xl border border-[#262626] bg-[#111] p-3"><ChannelLogo name={channel.name} logoUrl={channel.logoUrl} seed={channel.id} size="md"/><div className="min-w-0 flex-1"><p className="truncate font-semibold text-white">{channel.name}</p><p className="truncate text-xs text-[#A1A1AA]">{channel.countryName}</p></div><button type="button" onClick={() => onPlay(channel)} aria-label={'Play '+channel.name} title="Play" className="rounded-lg p-2 text-cyan-300 hover:bg-white/10"><Play className="h-4 w-4"/></button><button type="button" onClick={() => onRemove(channel.id)} aria-label={'Remove '+channel.name+' from Unavailable'} title="Remove from Unavailable" className="rounded-lg p-2 text-[#A1A1AA] hover:bg-white/10 hover:text-rose-300"><Trash2 className="h-4 w-4"/></button></article>)}</div>}
    </div>
  );
};
