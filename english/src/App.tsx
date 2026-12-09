// 영어 모험 — 화면 길잡이(해시 라우팅). 프로필이 없으면 시작 화면으로.
import { Component, useEffect, type ReactNode } from 'react';
import { StoreProvider, useStore } from './ui/store';
import { useRoute, go } from './ui/router';
import { ProfilePick, NewProfile, Placement } from './screens/Start';
import { Home } from './screens/Home';
import { Adventure } from './screens/Adventure';
import { Playground, FreePlay, Weekly, Dex, KidSettings } from './screens/Play';
import { Bookshelf, StoryScreen } from './screens/Story';
import { Shop, Money } from './screens/Money';
import { Parent } from './screens/Parent';
import { Family } from './screens/Family';
import { OnlineProvider } from './online/OnlineProvider';
import { shopItem } from './engine/shop';
import { setRate } from './ui/speech';
import type { GameId } from './engine/types';
import { GAME_IDS } from './engine/types';

const NEEDS_PROFILE = new Set(['placement', 'home', 'adventure', 'play', 'weekly', 'dex', 'books', 'story', 'shop', 'money', 'settings']);

function Router() {
  const r = useRoute();
  const { profile, parentOk, setParentOk } = useStore();
  const [a, b] = r;
  const theme = profile?.equipped.theme ? shopItem(profile.equipped.theme) : undefined;
  useEffect(() => {
    document.documentElement.style.setProperty('--theme', theme && theme.kind === 'theme' ? theme.color : '#8ecae6');
  }, [theme]);
  useEffect(() => { if (profile) setRate(profile.prefs.rate); }, [profile?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  // 부모 화면을 떠나면 부모 모드는 다시 잠긴다
  useEffect(() => { if (a !== 'parent' && parentOk) setParentOk(false); }, [a, parentOk, setParentOk]);
  const blocked = a && NEEDS_PROFILE.has(a) && !profile;
  useEffect(() => { if (blocked) go('#/'); }, [blocked]);
  if (blocked) return null;
  switch (a) {
    case undefined: return <ProfilePick />;
    case 'new': return <NewProfile />;
    case 'placement': return <Placement />;
    case 'home': return <Home />;
    case 'adventure': return <Adventure />;
    case 'play': return b && (GAME_IDS as string[]).includes(b) ? <FreePlay key={b} game={b as GameId} /> : <Playground />;
    case 'weekly': return <Weekly />;
    case 'dex': return <Dex />;
    case 'books': return <Bookshelf />;
    case 'story': return <StoryScreen id={b ?? ''} />;
    case 'shop': return <Shop />;
    case 'money': return <Money />;
    case 'parent': return <Parent />;
    case 'family': return <Family sub={b} />;
    case 'settings': return <KidSettings />;
    default: return <ProfilePick />;
  }
}

class Catch extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  render() {
    if (this.state.err) return (
      <div className="screen center col">
        <h2>앗, 문제가 생겼어요 😵</h2>
        <p className="muted">{this.state.err.message}</p>
        <button className="btn btn-primary btn-big" onClick={() => { this.setState({ err: null }); go('#/home'); }}>내 섬으로</button>
      </div>
    );
    return this.props.children;
  }
}

export default function App() {
  return (
    <StoreProvider>
      <OnlineProvider>
        <Catch><Router /></Catch>
      </OnlineProvider>
    </StoreProvider>
  );
}
