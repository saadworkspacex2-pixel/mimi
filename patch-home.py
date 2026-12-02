import re

p = 'App.tsx'
s = open(p).read()

home_at = s.index("{route.name === 'home' && (")
diary_at = s.index("{route.name === 'diary' && (")
home = s[home_at:diary_at]

feed_start = home.index('<main className="feed">')
feed_end = home.index('</main>') + len('</main>')
feed_jsx = home[feed_start:feed_end]
rest = home.replace(feed_jsx, '')

rail_start = rest.index('<div className="rail">')
last_close = rest.rfind('</section>')
m = re.compile(r'</section>(\s*\n\s*</div>)').match(rest, last_close)
rail_jsx = rest[rail_start:m.end()]

stats_at = rail_jsx.index('<section className="glass panel reveal"')
stats_jsx = rail_jsx[stats_at:rail_jsx.rindex('</section>') + len('</section>')]
diary_rail_jsx = rail_jsx[rail_jsx.index('<DiaryRail'):]
diary_rail_jsx = diary_rail_jsx[:diary_rail_jsx.index('/>') + 2]

print('parts:', len(feed_jsx), len(diary_rail_jsx), len(stats_jsx))


def dedent(text, n=16):
    return '\n'.join(line[n:] if line.startswith(' ' * n) else line for line in text.split('\n'))


new_home = """          {route.name === 'home' && (
            isMobile ? (
              <MobileDeck index={deckIndex} slides={deckSlides} />
            ) : (
              <motion.div key="home" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }}>
                <div className="grid">
                  {daresNode}
                  {feedMain}
                  <div className="rail">
                    {diaryRailNode}
                    {statsNode}
                  </div>
                </div>
              </motion.div>
            )
          )}

"""
s = s[:home_at] + new_home + s[diary_at:]

marker = "  return (\n    <FacesProvider profiles={state?.profiles}>"
assert marker in s

nodes = """  /* ------------------------------------------------------- shared pieces
     one feed, one diary rail, one dare board: the desktop grid and the four
     rooms of the phone deck are built from exactly the same nodes. */

  const feedMain = (
""" + dedent(feed_jsx) + """
  );

  const diaryRailNode = (
""" + dedent(diary_rail_jsx) + """
  );

  const statsNode = (
""" + dedent(stats_jsx) + """
  );

  const daresNode = (
    <DareBoard dares={state?.dares ?? []} me={me} onAdd={addDare} onToggle={toggleDare} onDelete={deleteDare} />
  );

  const deckProfileMember: Member = route.name === 'profile' ? route.member : me;

  const profileNode = profiles ? (
    <ProfilePage
      profile={profiles[deckProfileMember]}
      viewer={me}
      onBack={backHome}
      onSave={saveProfile}
      onUpload={async (files) => {
        const media = await upload(files);
        return media[0]?.url ?? '';
      }}
      onOpenPhoto={(url) => setLightbox({ id: url, kind: 'image', url, name: 'profile' })}
    />
  ) : null;

  const deckSlides = [
    { id: 'home', label: 'Ghor', node: feedMain },
    { id: 'diary', label: 'Diary', node: <div className="rail deck-rail">{diaryRailNode}{statsNode}</div> },
    { id: 'dares', label: 'Dares', node: <div className="rail deck-rail">{daresNode}</div> },
    { id: 'me', label: 'Ami', node: profileNode },
  ];

"""
s = s.replace(marker, nodes + marker, 1)
open(p, 'w').write(s)
print('written', len(s))
