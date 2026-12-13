# Saved Fog Areas

Refresh Foundry after installing Local Scripts. On a scene with Simple Fog active, select its controls and click the **Saved Fog Areas** bookmark button.

1. Select **Record new area**, then draw with Simple Fog. Use any combination of supported brush, box, ellipse or polygon strokes; the saved area is the union of the strokes, regardless of whether you used reveal or hide.
2. Click **Saved Fog Areas** again and select **Save and restore fog**. Give the area a name. The previous fog state, including existing exploration, is restored automatically. **Discard and restore fog** cancels instead.
3. Later, use **Show area** or **Hide area** and select its name. Each action is one Simple Fog undo step (activate Simple Fog and press Ctrl+Z). **Hide** covers the entire area, including previously explored portions; it is not an inverse of a previous show. Deleting a saved area does not change fog.

Areas belong to the scene and level where they were drawn. Names and shapes are stored in that scene's `local-scripts.savedFogAreas` flag.

**Important:** Recording uses real fog strokes. Connected players can see changes as you draw, before fog is restored, so record with players disconnected. Do not have another GM edit fog or use undo while recording. A browser refresh loses an unfinished recording and leaves its strokes on the scene; undo them manually. Saving is refused if the earlier history has changed. Existing labels or tokens can be exposed by showing an area. If fog or scene updates fail, check the scene before trying again.

The button requires Simple Fog and the Local Scripts module. It is self-contained and does not require the retired altitude-aware watchtower scripts or terrain catalog.
