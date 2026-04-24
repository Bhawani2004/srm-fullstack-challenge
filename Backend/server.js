const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

function isValidEdge(edge) {
  if (!edge || typeof edge !== "string") return false;
  edge = edge.trim();
  const regex = /^[A-Z]->[A-Z]$/;
  if (!regex.test(edge)) return false;

  const [parent, child] = edge.split("->");
  if (parent === child) return false;

  return true;
}

app.post("/bfhl", (req, res) => {
  const input = req.body.data || [];

  let invalid_entries = [];
  let duplicate_edges = [];
  let seen = new Set();
  let edges = [];

  input.forEach(e => {
    const trimmed = (e || "").trim();

    if (!isValidEdge(trimmed)) {
      invalid_entries.push(e);
      return;
    }

    if (seen.has(trimmed)) {
      if (!duplicate_edges.includes(trimmed)) {
        duplicate_edges.push(trimmed);
      }
    } else {
      seen.add(trimmed);
      edges.push(trimmed);
    }
  });

  // Build graph
  let children = {};
  let parentOf = {};

  edges.forEach(edge => {
    const [p, c] = edge.split("->");

    if (!children[p]) children[p] = [];
    if (!children[c]) children[c] = [];

    if (!parentOf[c]) {
      children[p].push(c);
      parentOf[c] = p;
    }
  });

  let nodes = new Set();
  edges.forEach(e => {
    const [p, c] = e.split("->");
    nodes.add(p);
    nodes.add(c);
  });

  // find roots
  let roots = [...nodes].filter(n => !parentOf[n]);

  // if no root → cycle group
  if (roots.length === 0 && nodes.size > 0) {
    roots = [Array.from(nodes).sort()[0]];
  }

  let visitedGlobal = new Set();
  let hierarchies = [];
  let total_trees = 0;
  let total_cycles = 0;
  let largest_tree_root = "";
  let maxDepth = 0;

  function dfs(node, visited, path) {
    if (path.has(node)) return { cycle: true };

    path.add(node);
    visited.add(node);

    let subtree = {};
    let depth = 1;

    for (let child of children[node] || []) {
      let result = dfs(child, visited, new Set(path));
      if (result.cycle) return { cycle: true };

      subtree[child] = result.tree;
      depth = Math.max(depth, 1 + result.depth);
    }

    return { tree: subtree, depth };
  }

  for (let root of roots) {
    if (visitedGlobal.has(root)) continue;

    let result = dfs(root, visitedGlobal, new Set());

    if (result.cycle) {
      hierarchies.push({
        root,
        tree: {},
        has_cycle: true
      });
      total_cycles++;
    } else {
      let treeObj = {};
      treeObj[root] = result.tree;

      hierarchies.push({
        root,
        tree: treeObj,
        depth: result.depth
      });

      total_trees++;

      if (
        result.depth > maxDepth ||
        (result.depth === maxDepth && root < largest_tree_root)
      ) {
        maxDepth = result.depth;
        largest_tree_root = root;
      }
    }
  }

  res.json({
    user_id: "Bhawana Bhawani",  
    email_id: "bb0001@srmist.edu.in", 
    college_roll_number: "RA2311003050198", 
    hierarchies,
    invalid_entries,
    duplicate_edges,
    summary: {
      total_trees,
      total_cycles,
      largest_tree_root
    }
  });
});

app.listen(3000, () => console.log("Server running on port 3000"));