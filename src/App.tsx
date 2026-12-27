import { LcdScreen } from "./components/LcdScreen";
import { PhoneChassis } from "./components/PhoneChassis";
import {
  useKeyboardControls,
  useSwipeControls,
} from "./hooks/useInputControls";
import { useSnakeGame } from "./hooks/useSnakeGame";

export default function App() {
  const game = useSnakeGame();

  useKeyboardControls({
    onDirection: game.handleDirection,
    onNavi: game.handleNaviAction,
    onMenu: game.openMenu,
    onRestart: game.restart,
  });

  const swipeHandlers = useSwipeControls(game.handleDirection);

  return (
    <main className="app-shell">
      <PhoneChassis
        status={game.state.status}
        onDirection={game.handleDirection}
        onNavi={game.handleNaviAction}
        onMenu={game.openMenu}
        onRestart={game.restart}
        screen={
          <LcdScreen
            state={game.state}
            activeHighScore={game.activeHighScore}
            isNewBest={game.isNewBest}
            menuFocus={game.menuFocus}
            swipeHandlers={swipeHandlers}
            onStart={game.start}
            onResume={game.resume}
            onRestart={game.restart}
            onOpenMenu={game.openMenu}
            onSelectMode={game.selectMode}
            onSelectSpeed={game.selectSpeed}
            onStepSpeed={game.stepSpeed}
            onFocusMenu={game.setMenuFocus}
          />
        }
      />
      <footer className="app-footer">
        <p className="desktop-hint">Arrows / WASD · Space Pause · R Restart</p>
        <p className="app-credit">
          Crafted by{" "}
          <a
            className="app-credit-link"
            href="https://fatihkarasoglu.github.io/portfolio/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Fatih Karaşoğlu
          </a>
        </p>
        <p className="app-dedication">
          Ahmet ve Nalan&apos;a, hatırınıza hürmetle...
        </p>
      </footer>
    </main>
  );
}
