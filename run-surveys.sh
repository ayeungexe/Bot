#!/bin/bash

EMAIL="alan.myeung@gmail.com"
PASSWORD="Zero11223344!!@@"
TARGET_SURVEYS=10
COMPLETED=0

echo "Starting Survey Junkie Bot - Target: $TARGET_SURVEYS surveys"
echo "================================================"

for i in $(seq 1 $TARGET_SURVEYS); do
  echo ""
  echo "[$i/$TARGET_SURVEYS] Starting survey attempt $i..."
  echo "------------------------------------------------"
  
  SURVEYJUNKIE_EMAIL="$EMAIL" SURVEYJUNKIE_PASSWORD="$PASSWORD" \
    npx tsx server/bots/surveyJunkieBot.ts --headless=true 2>&1 | \
    tee /tmp/survey-$i.log
  
  EXIT_CODE=$?
  
  if [ $EXIT_CODE -eq 0 ]; then
    COMPLETED=$((COMPLETED + 1))
    echo "✓ Survey $i completed successfully!"
  else
    echo "✗ Survey $i failed or no surveys available"
  fi
  
  if [ $i -lt $TARGET_SURVEYS ]; then
    echo "Waiting 10 seconds before next survey..."
    sleep 10
  fi
done

echo ""
echo "================================================"
echo "Bot run completed!"
echo "Surveys completed: $COMPLETED / $TARGET_SURVEYS"
echo "================================================"
